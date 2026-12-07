import { authenticateRequest, getAdminClient, sendJson } from '../../server/payments'

const allowed = new Set(['picked_up', 'in_transit', 'delivered'])

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed.' })
  try {
    const { user } = await authenticateRequest(req)
    const shipmentId = String(req.body?.shipmentId || '')
    const nextStatus = String(req.body?.status || '')
    const description = typeof req.body?.description === 'string' ? req.body.description.trim().slice(0, 400) : null
    const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

    if (!uuid.test(shipmentId) || !allowed.has(nextStatus)) {
      return sendJson(res, 400, { error: 'A valid shipment and delivery milestone are required.' })
    }

    const admin = getAdminClient()
    const [{ data: profile, error: profileError }, { data: driver, error: driverError }] = await Promise.all([
      admin.from('profiles').select('account_type').eq('id', user.id).maybeSingle(),
      admin.from('driver_profiles').select('verification_status').eq('user_id', user.id).maybeSingle(),
    ])
    if (profileError) throw profileError
    if (driverError) throw driverError
    if (profile?.account_type !== 'driver') return sendJson(res, 403, { error: 'A driver account is required.' })
    if (driver?.verification_status !== 'verified') return sendJson(res, 403, { error: 'Driver verification is required before updating a delivery.' })

    const { data, error } = await admin.rpc('twale_update_driver_milestone', {
      p_shipment_id: shipmentId,
      p_driver_id: user.id,
      p_next_status: nextStatus,
      p_description: description,
    })
    if (error) {
      const message = String(error.message || '')
      if (message.includes('not assigned') || message.includes('out of sequence') || message.includes('already completed')) {
        return sendJson(res, 409, { error: message })
      }
      if (message.includes('verification is required')) return sendJson(res, 403, { error: message })
      if (message.includes('Sign in')) return sendJson(res, 401, { error: message })
      throw error
    }

    const result = Array.isArray(data) ? data[0] : data
    return sendJson(res, 200, {
      ok: true,
      shipmentId: result?.shipment_id || shipmentId,
      trackingCode: result?.tracking_code,
      status: result?.status || nextStatus,
    })
  } catch (error: any) {
    const status = Number(error?.status) || 500
    return sendJson(res, status, { error: status >= 500 ? 'Unable to update this delivery milestone right now.' : error.message })
  }
}
