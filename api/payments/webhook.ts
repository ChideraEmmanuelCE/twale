import {
  applyVerifiedPayment, getAdminClient, getPaymentConfig, paystackRequest,
  readRawBody, sendJson, verifyPaystackSignature,
} from '../../server/payments'

export const config = { api: { bodyParser: false } }

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed.' })
  try {
    const rawBody = await readRawBody(req)
    const { paystackKey } = getPaymentConfig()
    const signature = String(req.headers?.['x-paystack-signature'] || '')
    if (!verifyPaystackSignature(rawBody, signature, paystackKey)) {
      return sendJson(res, 401, { error: 'Invalid Paystack webhook signature.' })
    }

    const event = JSON.parse(rawBody.toString('utf8'))
    if (event?.event !== 'charge.success') {
      return sendJson(res, 200, { received: true, ignored: true })
    }

    const reference = String(event?.data?.reference || '')
    if (!reference) return sendJson(res, 200, { received: true, ignored: true })

    const admin = getAdminClient()
    const { data: payment, error } = await admin.from('payment_records')
      .select('id,shipment_id,payer_id,provider,provider_reference,amount_minor,currency,status')
      .eq('provider_reference', reference).eq('provider', 'paystack').maybeSingle()
    if (error) throw error
    if (!payment) return sendJson(res, 200, { received: true, ignored: true, reason: 'No matching Twale payment.' })

    if (Number(event.data.amount) !== Number(payment.amount_minor) ||
        String(event.data.currency).toUpperCase() !== String(payment.currency).trim().toUpperCase()) {
      await admin.from('payment_records').update({
        failure_reason: 'Signed Paystack webhook amount or currency did not match the saved payment.',
        updated_at: new Date().toISOString(),
      }).eq('id', payment.id).eq('status', 'pending')
      return sendJson(res, 400, { error: 'Webhook amount or currency mismatch.' })
    }

    const transaction = await paystackRequest('/transaction/verify/' + encodeURIComponent(reference), paystackKey)
    if (transaction.status !== 'success') return sendJson(res, 200, { received: true, pending: true })
    await applyVerifiedPayment(admin, payment, transaction)
    return sendJson(res, 200, { received: true, processed: true })
  } catch (error) {
    return sendJson(res, 500, { error: 'Webhook processing failed. Paystack may retry this notification.' })
  }
}
