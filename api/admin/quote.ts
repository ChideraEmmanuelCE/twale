import { authenticateTwaleAdmin } from '../../server/admin'
import { sendJson } from '../../server/payments'

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed.' })
  try {
    const { admin, user } = await authenticateTwaleAdmin(req)
    const shipmentId = String(req.body?.shipmentId || '')
    const amountNaira = Number(req.body?.amountNaira)
    const amountMinor = Math.round(amountNaira * 100)
    const note = String(req.body?.note || '').trim().slice(0, 240)
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(shipmentId)) {
      return sendJson(res, 400, { error: 'A valid shipment is required.' })
    }
    if (!Number.isFinite(amountNaira) || !Number.isSafeInteger(amountMinor) || amountMinor < 100 || amountMinor > 5_000_000_000) {
      return sendJson(res, 400, { error: 'Enter a quote between ₦1 and ₦50,000,000.' })
    }

    const { data: shipment, error: shipmentError } = await admin.from('shipments')
      .select('id,sender_id,status,tracking_code,quote_amount_minor')
      .eq('id', shipmentId).maybeSingle()
    if (shipmentError) throw shipmentError
    if (!shipment) return sendJson(res, 404, { error: 'Shipment not found.' })
    if (!['draft', 'quoted', 'awaiting_payment'].includes(shipment.status)) {
      return sendJson(res, 409, { error: 'This shipment can no longer be quoted in its current status.' })
    }

    const { data: paid, error: paidError } = await admin.from('payment_records')
      .select('id').eq('shipment_id', shipment.id).eq('status', 'success').limit(1)
    if (paidError) throw paidError
    if (paid?.length) return sendJson(res, 409, { error: 'This shipment already has a successful payment and cannot be re-quoted.' })

    const { data: pending, error: pendingError } = await admin.from('payment_records')
      .select('id').eq('shipment_id', shipment.id).eq('status', 'pending').limit(1)
    if (pendingError) throw pendingError
    if (pending?.length) return sendJson(res, 409, { error: 'A payment checkout is already pending. Wait for it to expire or be reconciled before changing the quote.' })

    const { error: updateError } = await admin.from('shipments')
      .update({
        quote_amount_minor: amountMinor,
        status: 'quoted',
        updated_at: new Date().toISOString(),
      })
      .eq('id', shipment.id)
    if (updateError) throw updateError

    const { error: eventError } = await admin.from('shipment_events').insert({
      shipment_id: shipment.id,
      actor_id: user.id,
      event_type: 'quote_issued',
      description: 'Twale operations issued an approved delivery quote of ₦' + amountNaira.toLocaleString('en-NG') + (note ? '. ' + note : '.'),
    })
    if (eventError) throw eventError

    return sendJson(res, 200, {
      ok: true,
      shipmentId: shipment.id,
      trackingCode: shipment.tracking_code,
      quoteAmountMinor: amountMinor,
      status: 'quoted',
    })
  } catch (error: any) {
    const status = Number(error?.status) || 500
    return sendJson(res, status, { error: status >= 500 ? 'Unable to issue this quote right now.' : error.message })
  }
}
