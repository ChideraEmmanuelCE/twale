import { authenticateRequest, getAdminClient, sendJson } from '../../server/payments'

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed.' })
  try {
    const { user } = await authenticateRequest(req)
    const offerId = String(req.body?.offerId || '')
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(offerId)) {
      return sendJson(res, 400, { error: 'A valid delivery offer is required.' })
    }

    const admin = getAdminClient()
    const [{ data: profile, error: profileError }, { data: driver, error: driverError }] = await Promise.all([
      admin.from('profiles').select('account_type').eq('id', user.id).maybeSingle(),
      admin.from('driver_profiles').select('verification_status').eq('user_id', user.id).maybeSingle(),
    ])
    if (profileError) throw profileError
    if (driverError) throw driverError
    if (profile?.account_type !== 'driver') return sendJson(res, 403, { error: 'A driver account is required.' })
    if (driver?.verification_status !== 'verified') return sendJson(res, 403, { error: 'Your driver account must be verified before accepting delivery offers.' })

    const { data, error } = await admin.rpc('twale_accept_delivery_offer', {
      p_offer_id: offerId,
      p_driver_id: user.id,
    })
    if (error) {
      const message = String(error.message || '')
      if (message.includes('no longer available') || message.includes('already been assigned')) {
        return sendJson(res, 409, { error: 'This delivery offer is no longer available. Refresh your offers.' })
      }
      if (message.includes('verification is required')) return sendJson(res, 403, { error: 'Driver verification is required.' })
      throw error
    }
    return sendJson(res, 200, {
      ok: true,
      trackingCode: data?.tracking_code,
      shipmentId: data?.shipment_id,
      status: data?.status || 'assigned',
      message: 'Delivery offer accepted. The shipment is now assigned to your driver account.',
    })
  } catch (error: any) {
    const status = Number(error?.status) || 500
    return sendJson(res, status, { error: status >= 500 ? 'Unable to accept this delivery offer right now.' : error.message })
  }
}
