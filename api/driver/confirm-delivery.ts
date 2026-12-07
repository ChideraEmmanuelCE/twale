import { authenticateRequest, getAdminClient, sendJson } from '../../server/payments'

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed.' })
  try {
    const { user } = await authenticateRequest(req)
    const shipmentId = String(req.body?.shipmentId || '')
    const path = String(req.body?.path || '')
    const recipientName = String(req.body?.recipientName || '').trim()
    const notes = typeof req.body?.notes === 'string' ? req.body.notes.trim().slice(0, 500) : null
    if (!uuid.test(shipmentId) || recipientName.length < 2 || recipientName.length > 120 || !path.startsWith(user.id + '/' + shipmentId + '/') || path.length > 500) {
      return sendJson(res, 400, { error: 'A valid shipment, recipient name and uploaded proof photo are required.' })
    }

    const admin = getAdminClient()
    const [{ data: profile, error: profileError }, { data: driver, error: driverError }] = await Promise.all([
      admin.from('profiles').select('account_type').eq('id', user.id).maybeSingle(),
      admin.from('driver_profiles').select('verification_status').eq('user_id', user.id).maybeSingle(),
    ])
    if (profileError) throw profileError
    if (driverError) throw driverError
    if (profile?.account_type !== 'driver' || driver?.verification_status !== 'verified') return sendJson(res, 403, { error: 'Only verified drivers can submit delivery proof.' })

    const folder = user.id + '/' + shipmentId
    const fileName = path.slice(folder.length + 1)
    const { data: objects, error: storageError } = await admin.storage.from('delivery-proofs').list(folder, { search: fileName, limit: 10 })
    if (storageError) throw storageError
    if (!(objects || []).some((object: any) => object.name === fileName && object.id)) {
      return sendJson(res, 400, { error: 'The proof photo has not finished uploading. Please try again.' })
    }

    const { data, error } = await admin.rpc('twale_confirm_delivery_proof', {
      p_shipment_id: shipmentId,
      p_driver_id: user.id,
      p_recipient_name: recipientName,
      p_photo_path: path,
      p_notes: notes,
    })
    if (error) {
      const message = String(error.message || '')
      if (message.includes('not assigned') || message.includes('only be submitted') || message.includes('already exists')) return sendJson(res, 409, { error: message })
      if (message.includes('Verified driver')) return sendJson(res, 403, { error: message })
      throw error
    }
    const result = Array.isArray(data) ? data[0] : data
    return sendJson(res, 200, { ok: true, shipmentId: result?.shipment_id || shipmentId, trackingCode: result?.tracking_code, status: 'delivered', deliveredAt: result?.delivered_at })
  } catch (error: any) {
    const status = Number(error?.status) || 500
    return sendJson(res, status, { error: status >= 500 ? 'Unable to confirm delivery proof right now.' : error.message })
  }
}
