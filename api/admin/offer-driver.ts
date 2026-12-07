import { authenticateTwaleAdmin } from '../../server/admin'
import { sendJson } from '../../server/payments'

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed.' })
  try {
    const { admin, user } = await authenticateTwaleAdmin(req)
    const shipmentId = String(req.body?.shipmentId || '')
    const driverId = String(req.body?.driverId || '')
    const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    if (!uuid.test(shipmentId) || !uuid.test(driverId)) {
      return sendJson(res, 400, { error: 'A valid shipment and driver are required.' })
    }

    const [{ data: shipment, error: shipmentError }, { data: driver, error: driverError }, { data: profile, error: profileError }] = await Promise.all([
      admin.from('shipments').select('id,tracking_code,status,assigned_driver_id').eq('id', shipmentId).maybeSingle(),
      admin.from('driver_profiles').select('user_id,legal_name,vehicle_type,verification_status').eq('user_id', driverId).maybeSingle(),
      admin.from('profiles').select('account_type').eq('id', driverId).maybeSingle(),
    ])
    if (shipmentError) throw shipmentError
    if (driverError) throw driverError
    if (profileError) throw profileError
    if (!shipment) return sendJson(res, 404, { error: 'Shipment not found.' })
    if (shipment.status !== 'ready_for_matching' || shipment.assigned_driver_id) {
      return sendJson(res, 409, { error: 'This shipment is not available for driver matching.' })
    }
    if (!driver || driver.verification_status !== 'verified' || profile?.account_type !== 'driver') {
      return sendJson(res, 409, { error: 'Only a verified Twale driver can receive a delivery offer.' })
    }

    const { data: existing, error: existingError } = await admin.from('delivery_offers')
      .select('id,status').eq('shipment_id', shipment.id).eq('driver_id', driverId)
      .in('status', ['offered', 'accepted']).limit(1).maybeSingle()
    if (existingError) throw existingError
    if (existing) return sendJson(res, 409, { error: existing.status === 'accepted' ? 'This driver has already accepted the shipment.' : 'This driver already has an active offer for this shipment.' })

    const { data: offer, error: offerError } = await admin.from('delivery_offers')
      .insert({
        shipment_id: shipment.id,
        driver_id: driverId,
        status: 'offered',
        offered_at: new Date().toISOString(),
      })
      .select('id')
      .single()
    if (offerError) throw offerError

    const { error: eventError } = await admin.from('shipment_events').insert({
      shipment_id: shipment.id,
      actor_id: user.id,
      event_type: 'driver_offer_sent',
      description: 'A delivery offer was sent to a verified Twale driver.',
    })
    if (eventError) throw eventError

    return sendJson(res, 200, {
      ok: true,
      offerId: offer.id,
      trackingCode: shipment.tracking_code,
      driverName: driver.legal_name,
      vehicleType: driver.vehicle_type,
      status: 'offered',
    })
  } catch (error: any) {
    const status = Number(error?.status) || 500
    return sendJson(res, status, { error: status >= 500 ? 'Unable to send this driver offer.' : error.message })
  }
}
