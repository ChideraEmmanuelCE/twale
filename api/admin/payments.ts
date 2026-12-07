import { authenticateTwaleAdmin } from '../../server/admin'
import {
  applyVerifiedPayment, getPaymentConfig, paystackRequest, sendJson,
} from '../../server/payments'

export default async function handler(req: any, res: any) {
  const operation = String(req.query?.operation || '')
  if (operation === 'reconcile') {
    if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed.' })
  try {
    const { admin } = await authenticateTwaleAdmin(req)
    const { paystackKey } = getPaymentConfig()
    const paymentId = String(req.body?.paymentId || '')
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(paymentId)) {
      return sendJson(res, 400, { error: 'A valid payment record is required.' })
    }

    const { data: payment, error } = await admin.from('payment_records')
      .select('id,shipment_id,payer_id,provider,provider_reference,amount_minor,currency,status')
      .eq('id', paymentId).maybeSingle()
    if (error) throw error
    if (!payment || payment.provider !== 'paystack') return sendJson(res, 404, { error: 'Paystack payment record not found.' })
    if (payment.status === 'success') return sendJson(res, 200, { status: 'success', alreadyPaid: true, message: 'This payment is already reconciled.' })
    if (!['pending', 'failed', 'abandoned'].includes(payment.status)) {
      return sendJson(res, 409, { error: 'This payment cannot be reconciled from its current status.' })
    }

    const transaction = await paystackRequest('/transaction/verify/' + encodeURIComponent(payment.provider_reference), paystackKey)
    if (String(transaction.reference) !== String(payment.provider_reference) ||
        Number(transaction.amount) !== Number(payment.amount_minor) ||
        String(transaction.currency).toUpperCase() !== String(payment.currency).trim().toUpperCase()) {
      return sendJson(res, 409, { error: 'Paystack transaction details do not match the recorded amount, currency or reference. No shipment status was changed.' })
    }

    if (transaction.status === 'success') {
      const result = await applyVerifiedPayment(admin, payment, transaction)
      return sendJson(res, 200, { status: 'success', alreadyPaid: result.alreadyPaid, message: 'Paystack confirmed the payment. Shipment payment state has been reconciled.' })
    }

    if (['failed', 'abandoned', 'reversed'].includes(transaction.status) && payment.status === 'pending') {
      const { error: updateError } = await admin.from('payment_records').update({
        status: transaction.status,
        checkout_url: null,
        failure_reason: String(transaction.gateway_response || transaction.message || transaction.status).slice(0, 400),
        updated_at: new Date().toISOString(),
      }).eq('id', payment.id).eq('status', 'pending')
      if (updateError) throw updateError
    }

    return sendJson(res, 202, {
      status: transaction.status || 'pending',
      message: transaction.status === 'failed' ? 'Paystack confirms that this transaction failed.' :
        transaction.status === 'abandoned' ? 'Paystack reports that this checkout was abandoned.' :
        'Paystack has not confirmed a final result. No shipment status was changed.',
    })
  } catch (error: any) {
    const status = Number(error?.status) || (String(error?.message || '').includes('configuration is incomplete') ? 503 : 500)
    return sendJson(res, status, { error: status >= 500 ? (status === 503 ? error.message : 'Unable to reconcile this payment right now.') : error.message })
  }
  }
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
    return sendJson(res, 200, { payments: (payments || []).map((payment: any) => ({ ...payment, shipment: byId.get(payment.shipment_id) || null })) })
  } catch (error: any) {
    const status = Number(error?.status) || 500
    return sendJson(res, status, { error: status >= 500 ? 'Unable to load the payment reconciliation queue.' : error.message })
  }
}