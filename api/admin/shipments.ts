import { authenticateTwaleAdmin } from '../../server/admin'
import { sendJson } from '../../server/payments'

export default async function handler(req: any, res: any) {
  if (req.method !== 'GET') return sendJson(res, 405, { error: 'Method not allowed.' })
  try {
    const { admin } = await authenticateTwaleAdmin(req)
    const { data, error } = await admin.from('shipments')
      .select('id,tracking_code,sender_id,assigned_driver_id,package_category,package_description,weight_kg,origin_city,destination_city,quote_amount_minor,estimate_amount_minor,route_distance_m,route_duration_s,status,created_at,shipment_addresses(pickup_address,delivery_address)')
      .in('status', ['draft', 'quoted', 'awaiting_payment', 'ready_for_matching', 'delivered'])
      .order('created_at', { ascending: false })
      .limit(100)
    if (error) throw error
    return sendJson(res, 200, { shipments: data || [] })
  } catch (error: any) {
    const status = Number(error?.status) || 500
    return sendJson(res, status, { error: status >= 500 ? 'Unable to load the operations queue.' : error.message })
  }
}
