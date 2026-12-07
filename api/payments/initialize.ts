import { randomBytes } from 'node:crypto'
import {
  authenticateRequest, getPaymentConfig, paystackRequest, safeAppOrigin, sendJson,
} from '../../server/payments'

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed.' })
  try {
    const { admin, user } = await authenticateRequest(req)
    const { paystackKey } = getPaymentConfig()
    if (!user.email) return sendJson(res, 400, { error: 'Your account needs a verified email address before payment.' })

    const shipmentId = String(req.body?.shipmentId || '')
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(shipmentId)) {
      return sendJson(res, 400, { error: 'A valid shipment is required.' })
    }

    const { data: profile, error: profileError } = await admin.from('profiles')
      .select('account_type').eq('id', user.id).single()
    if (profileError || profile?.account_type !== 'business') {
      return sendJson(res, 403, { error: 'Only the shipment owner using a business account can pay for this shipment.' })
    }

    const { data: shipment, error: shipmentError } = await admin.from('shipments')
      .select('id,sender_id,status,quote_amount_minor,currency,tracking_code')
      .eq('id', shipmentId).maybeSingle()
    if (shipmentError) throw shipmentError
    if (!shipment || shipment.sender_id !== user.id) return sendJson(res, 404, { error: 'Shipment not found.' })
    if (!['quoted', 'awaiting_payment'].includes(shipment.status)) {
      return sendJson(res, 409, { error: 'This shipment does not have an approved quote ready for payment.' })
    }

    const amount = Number(shipment.quote_amount_minor)
    if (!Number.isSafeInteger(amount) || amount < 100) {
      return sendJson(res, 409, { error: 'A valid Twale quote has not been issued for this shipment yet.' })
    }
    if (String(shipment.currency || 'NGN').trim().toUpperCase() !== 'NGN') {
      return sendJson(res, 409, { error: 'Only NGN payments are currently supported.' })
    }

    const { data: successful, error: successError } = await admin.from('payment_records')
      .select('id').eq('shipment_id', shipment.id).eq('status', 'success').limit(1)
    if (successError) throw successError
    if (successful?.length) return sendJson(res, 409, { error: 'This shipment has already been paid.' })

    const now = Date.now()
    const { data: pending, error: pendingError } = await admin.from('payment_records')
      .select('id,provider_reference,amount_minor,checkout_url,expires_at')
      .eq('shipment_id', shipment.id).eq('payer_id', user.id).eq('status', 'pending')
      .order('created_at', { ascending: false }).limit(1).maybeSingle()
    if (pendingError) throw pendingError
    if (pending?.checkout_url && Number(pending.amount_minor) === amount && pending.expires_at && new Date(pending.expires_at).getTime() > now) {
      return sendJson(res, 200, {
        authorization_url: pending.checkout_url,
        reference: pending.provider_reference,
        amount_minor: amount,
        currency: 'NGN',
        reused: true,
      })
    }
    if (pending) {
      const { error } = await admin.from('payment_records').update({
        status: 'abandoned',
        checkout_url: null,
        failure_reason: 'Previous checkout session expired or was interrupted.',
        updated_at: new Date().toISOString(),
      }).eq('id', pending.id).eq('status', 'pending')
      if (error) throw error
    }

    const reference = 'TW' + Date.now().toString(36).toUpperCase() + randomBytes(8).toString('hex').toUpperCase()
    const expiresAt = new Date(now + 30 * 60 * 1000).toISOString()
    const { data: payment, error: insertError } = await admin.from('payment_records')
      .insert({
        shipment_id: shipment.id,
        payer_id: user.id,
        provider: 'paystack',
        provider_reference: reference,
        amount_minor: amount,
        currency: 'NGN',
        status: 'pending',
        expires_at: expiresAt,
      })
      .select('id')
      .single()
    if (insertError) throw insertError

    try {
      const origin = safeAppOrigin(req)
      const data = await paystackRequest('/transaction/initialize', paystackKey, {
        method: 'POST',
        body: JSON.stringify({
          email: user.email,
          amount: String(amount),
          currency: 'NGN',
          reference,
          callback_url: origin + '/?payment=callback&reference=' + encodeURIComponent(reference),
          metadata: {
            shipment_id: shipment.id,
            tracking_code: shipment.tracking_code,
            payer_id: user.id,
            custom_fields: [
              { display_name: 'Twale shipment', variable_name: 'twale_shipment', value: shipment.tracking_code },
            ],
          },
        }),
      })
      if (!data?.authorization_url || !String(data.authorization_url).startsWith('https://checkout.paystack.com/')) {
        throw new Error('Paystack returned an invalid checkout URL.')
      }
      const { error: updatePaymentError } = await admin.from('payment_records')
        .update({ checkout_url: data.authorization_url, updated_at: new Date().toISOString() })
        .eq('id', payment.id)
      if (updatePaymentError) throw updatePaymentError

      const { error: updateShipmentError } = await admin.from('shipments')
        .update({ status: 'awaiting_payment', updated_at: new Date().toISOString() })
        .eq('id', shipment.id).in('status', ['quoted', 'awaiting_payment'])
      if (updateShipmentError) throw updateShipmentError

      await admin.from('shipment_events').insert({
        shipment_id: shipment.id,
        actor_id: user.id,
        event_type: 'payment_checkout_created',
        description: 'A Paystack checkout session was created for the approved delivery quote.',
      })

      return sendJson(res, 200, {
        authorization_url: data.authorization_url,
        reference,
        amount_minor: amount,
        currency: 'NGN',
        reused: false,
      })
    } catch (error) {
      await admin.from('payment_records').update({
        status: 'failed',
        checkout_url: null,
        failure_reason: error instanceof Error ? error.message.slice(0, 400) : 'Checkout initialization failed.',
        updated_at: new Date().toISOString(),
      }).eq('id', payment.id).eq('status', 'pending')
      throw error
    }
  } catch (error: any) {
    const status = Number(error?.status) || (String(error?.message || '').includes('configuration is incomplete') ? 503 : 500)
    return sendJson(res, status, { error: status >= 500 ? (status === 503 ? error.message : 'Unable to initialize payment right now. Please try again.') : error.message })
  }
}
