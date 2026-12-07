import {
  applyVerifiedPayment, authenticateRequest, getPaymentConfig, paystackRequest, sendJson,
} from '../../server/payments'

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed.' })
  try {
    const { admin, user } = await authenticateRequest(req)
    const { paystackKey } = getPaymentConfig()
    const reference = String(req.body?.reference || '').trim()
    if (!/^[A-Za-z0-9.=-]{8,100}$/.test(reference)) {
      return sendJson(res, 400, { error: 'A valid Paystack payment reference is required.' })
    }

    const { data: payment, error } = await admin.from('payment_records')
      .select('id,shipment_id,payer_id,provider,provider_reference,amount_minor,currency,status')
      .eq('provider_reference', reference)
      .eq('payer_id', user.id)
      .eq('provider', 'paystack')
      .maybeSingle()
    if (error) throw error
    if (!payment) return sendJson(res, 404, { error: 'Payment reference not found for this account.' })

    const transaction = await paystackRequest('/transaction/verify/' + encodeURIComponent(reference), paystackKey)
    if (String(transaction.reference) !== reference ||
        Number(transaction.amount) !== Number(payment.amount_minor) ||
        String(transaction.currency).toUpperCase() !== String(payment.currency).trim().toUpperCase()) {
      return sendJson(res, 409, { error: 'The Paystack transaction details do not match this shipment payment. No shipment status was changed.' })
    }

    if (transaction.status === 'success') {
      const result = await applyVerifiedPayment(admin, payment, transaction)
      return sendJson(res, 200, {
        status: 'success',
        message: result.alreadyPaid ? 'This payment was already confirmed.' : 'Payment confirmed. Your shipment is now ready for driver matching.',
        reference,
      })
    }

    if (['failed', 'abandoned', 'reversed'].includes(transaction.status) && payment.status === 'pending') {
      const { error: updateError } = await admin.from('payment_records')
        .update({
          status: transaction.status,
          failure_reason: String(transaction.gateway_response || transaction.message || transaction.status).slice(0, 400),
          checkout_url: null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', payment.id).eq('status', 'pending')
      if (updateError) throw updateError
    }

    return sendJson(res, 202, {
      status: transaction.status || 'pending',
      message: transaction.status === 'failed' ? 'Paystack reports that this payment failed. You can try again.' :
        transaction.status === 'abandoned' ? 'The checkout was not completed. You can try again.' :
        'Paystack has not confirmed this payment yet. Check again shortly.',
      reference,
    })
  } catch (error: any) {
    const status = Number(error?.status) || (String(error?.message || '').includes('configuration is incomplete') ? 503 : 500)
    return sendJson(res, status, { error: status >= 500 ? (status === 503 ? error.message : 'Unable to verify payment right now. Please try again.') : error.message })
  }
}
