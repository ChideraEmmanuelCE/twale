import { randomUUID } from 'node:crypto'
import { authenticateRequest, getAdminClient, sendJson } from '../../server/payments'

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const mimeExtensions: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed.' })
  try {
    const { user } = await authenticateRequest(req)
    const shipmentId = String(req.body?.shipmentId || '')
    const mime = String(req.body?.contentType || '').toLowerCase()
    const size = Number(req.body?.size)
    if (!uuid.test(shipmentId) || !mimeExtensions[mime] || !Number.isFinite(size) || size <= 0 || size > 5242880) {
      return sendJson(res, 400, { error: 'Choose a JPEG, PNG or WebP photo up to 5 MB.' })
    }

    const admin = getAdminClient()
    const [{ data: profile, error: profileError }, { data: driver, error: driverError }, { data: shipment, error: shipmentError }] = await Promise.all([
      admin.from('profiles').select('account_type').eq('id', user.id).maybeSingle(),
      admin.from('driver_profiles').select('verification_status').eq('user_id', user.id).maybeSingle(),
      admin.from('shipments').select('id,status,assigned_driver_id').eq('id', shipmentId).maybeSingle(),
    ])
    if (profileError) throw profileError
    if (driverError) throw driverError
    if (shipmentError) throw shipmentError
    if (profile?.account_type !== 'driver' || driver?.verification_status !== 'verified') return sendJson(res, 403, { error: 'Only verified drivers can submit delivery proof.' })
    if (!shipment || shipment.assigned_driver_id !== user.id) return sendJson(res, 404, { error: 'This delivery is not assigned to your account.' })
    if (shipment.status !== 'in_transit') return sendJson(res, 409, { error: 'Proof can only be submitted after the shipment is in transit.' })

    const path = user.id + '/' + shipmentId + '/' + randomUUID() + '.' + mimeExtensions[mime]
    const { data, error } = await admin.storage.from('delivery-proofs').createSignedUploadUrl(path, { upsert: false })
    if (error) throw error
    return sendJson(res, 200, { path, token: data.token, bucket: 'delivery-proofs' })
  } catch (error: any) {
    const status = Number(error?.status) || 500
    return sendJson(res, status, { error: status >= 500 ? 'Unable to prepare a secure proof upload.' : error.message })
  }
}
