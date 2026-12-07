import { authenticateRequest, getAdminClient, sendJson } from '../../server/payments'

export default async function handler(req: any, res: any) {
  if (req.method !== 'GET') return sendJson(res, 405, { error: 'Method not allowed.' })
  try {
    const { user } = await authenticateRequest(req)
    const admin = getAdminClient()
    const [{ data: profile, error: profileError }, { data: driver, error: driverError }] = await Promise.all([
      admin.from('profiles').select('account_type').eq('id', user.id).maybeSingle(),
      admin.from('driver_profiles').select('verification_status').eq('user_id', user.id).maybeSingle(),
    ])
    if (profileError) throw profileError
    if (driverError) throw driverError
    if (profile?.account_type !== 'driver') return sendJson(res, 403, { error: 'A driver account is required.' })
    if (driver?.verification_status !== 'verified') return sendJson(res, 403, { error: 'Driver verification is required before receiving live delivery offers.' })

    const { data: offers, error } = await admin.from('delivery_offers')
      .select('id,shipment_id,status,offered_at')
      .eq('driver_id', user.id).eq('status', 'offered')
      .order('offered_at', { ascending: false }).limit(100)
    if (error) throw error
    const shipmentIds = [...new Set((offers || []).map((offer: any) => offer.shipment_id))]
    const [{ data: shipments, error: shipmentError }, { data: addresses, error: addressError }] = await Promise.all([
      shipmentIds.length
        ? admin.from('shipments').select('id,tracking_code,package_category,package_description,weight_kg,origin_city,destination_city,route_distance_m,route_duration_s,status').in('id', shipmentIds)
        : Promise.resolve({ data: [], error: null } as any),
      shipmentIds.length
        ? admin.from('shipment_addresses').select('shipment_id,pickup_address,delivery_address').in('shipment_id', shipmentIds)
        : Promise.resolve({ data: [], error: null } as any),
    ])
    if (shipmentError) throw shipmentError
    if (addressError) throw addressError
    const shipmentMap = new Map((shipments || []).map((shipment: any) => [shipment.id, shipment]))
    const addressMap = new Map((addresses || []).map((address: any) => [address.shipment_id, address]))
    return sendJson(res, 200, {
      offers: (offers || []).flatMap((offer: any) => {
        const shipment: any = shipmentMap.get(offer.shipment_id)
        if (!shipment || shipment.status !== 'ready_for_matching') return []
        const address: any = addressMap.get(offer.shipment_id) || {}
        return [{
          id: offer.id,
          offeredAt: offer.offered_at,
          shipment: {
            id: shipment.id,
            trackingCode: shipment.tracking_code,
            category: shipment.package_category,
            description: shipment.package_description || '',
            weightKg: shipment.weight_kg == null ? null : Number(shipment.weight_kg),
            originCity: shipment.origin_city,
            destinationCity: shipment.destination_city,
            distanceKm: shipment.route_distance_m == null ? null : Number(shipment.route_distance_m) / 1000,
            durationMinutes: shipment.route_duration_s == null ? null : Number(shipment.route_duration_s) / 60,
            pickupAddress: address.pickup_address || shipment.origin_city,
            deliveryAddress: address.delivery_address || shipment.destination_city,
          },
        }]
      }),
    })
  } catch (error: any) {
    const status = Number(error?.status) || 500
    return sendJson(res, status, { error: status >= 500 ? 'Unable to load delivery offers.' : error.message })
  }
}
