import { getAdminClient, sendJson } from '../../server/payments'

const statusLabels: Record<string, string> = {
  draft: 'Draft',
  quoted: 'Awaiting payment',
  awaiting_payment: 'Awaiting payment',
  ready_for_matching: 'Ready for matching',
  assigned: 'Assigned',
  picked_up: 'Picked up',
  in_transit: 'In transit',
  delivered: 'Delivered',
  delivery_failed: 'Delivery failed',
  cancelled: 'Cancelled',
  returned: 'Returned',
}

export default async function handler(req: any, res: any) {
  if (req.method !== 'GET') return sendJson(res, 405, { error: 'Method not allowed.' })
  const trackingCode = String(req.query?.code || '').trim().toUpperCase()
  if (!/^TW-[A-Z0-9-]{4,24}$/.test(trackingCode)) {
    return sendJson(res, 400, { error: 'Enter a valid Twale tracking reference.' })
  }

  try {
    const admin = getAdminClient()
    const { data: shipment, error } = await admin.from('shipments')
      .select('id,tracking_code,package_category,weight_kg,origin_city,destination_city,status,created_at')
      .eq('tracking_code', trackingCode)
      .maybeSingle()
    if (error) throw error
    if (!shipment) return sendJson(res, 404, { error: 'No shipment was found for that tracking reference.' })

    const { data: events, error: eventError } = await admin.from('shipment_events')
      .select('event_type,created_at')
      .eq('shipment_id', shipment.id)
      .order('created_at', { ascending: true })
      .limit(50)
    if (eventError) throw eventError

    return sendJson(res, 200, {
      shipment: {
        trackingCode: shipment.tracking_code,
        category: shipment.package_category,
        weightKg: shipment.weight_kg == null ? null : Number(shipment.weight_kg),
        originCity: shipment.origin_city,
        destinationCity: shipment.destination_city,
        status: statusLabels[shipment.status] || 'In progress',
        createdAt: shipment.created_at,
      },
      events: (events || []).map((event: any) => ({
        eventType: event.event_type,
        createdAt: event.created_at,
      })),
    })
  } catch {
    return sendJson(res, 500, { error: 'Tracking is temporarily unavailable. Please try again.' })
  }
}
