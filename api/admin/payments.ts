import { authenticateTwaleAdmin } from '../../server/admin'
import { sendJson } from '../../server/payments'

export default async function handler(req: any, res: any) {
  if (req.method !== 'GET') return sendJson(res, 405, { error: 'Method not allowed.' })
  try {
    const { admin } = await authenticateTwaleAdmin(req)
    const { data: payments, error } = await admin.from('payment_records')
      .select('id,shipment_id,payer_id,provider,provider_reference,provider_transaction_id,amount_minor,currency,status,paid_at,created_at,expires_at,failure_reason')
      .in('status', ['pending', 'failed', 'abandoned'])
      .order('created_at', { ascending: false })
      .limit(100)
    if (error) throw error
    const shipmentIds = [...new Set((payments || []).map((payment: any) => payment.shipment_id))]
    const { data: shipments, error: shipmentError } = shipmentIds.length
      ? await admin.from('shipments').select('id,tracking_code,origin_city,destination_city,status').in('id', shipmentIds)
      : { data: [], error: null }
    if (shipmentError) throw shipmentError
    const byId = new Map((shipments || []).map((shipment: any) => [shipment.id, shipment]))
    return sendJson(res, 200, {
      payments: (payments || []).map((payment: any) => ({
        ...payment,
        shipment: byId.get(payment.shipment_id) || null,
      })),
    })
  } catch (error: any) {
    const status = Number(error?.status) || 500
    return sendJson(res, status, { error: status >= 500 ? 'Unable to load the payment reconciliation queue.' : error.message })
  }
}
