import { authenticateRequest, getAdminClient, sendJson } from '../../server/payments'

export default async function handler(req: any, res: any) {
  if (req.method !== 'GET') return sendJson(res, 405, { error: 'Method not allowed.' })
  try {
    const { user } = await authenticateRequest(req)
    const paymentId = String(req.query?.paymentId || '')
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(paymentId)) {
      return sendJson(res, 400, { error: 'A valid payment record is required.' })
    }

    const admin = getAdminClient()
    const { data: payment, error: paymentError } = await admin.from('payment_records')
      .select('id,shipment_id,payer_id,provider,provider_reference,provider_transaction_id,amount_minor,currency,status,paid_at,created_at')
      .eq('id', paymentId).eq('payer_id', user.id).maybeSingle()
    if (paymentError) throw paymentError
    if (!payment || payment.status !== 'success' || !payment.paid_at) {
      return sendJson(res, 404, { error: 'A receipt is available only for a confirmed payment belonging to your account.' })
    }

    const { data: shipment, error: shipmentError } = await admin.from('shipments')
      .select('id,tracking_code,sender_id,package_category,package_description,weight_kg,origin_city,destination_city,quote_amount_minor,currency')
      .eq('id', payment.shipment_id).eq('sender_id', user.id).maybeSingle()
    if (shipmentError) throw shipmentError
    if (!shipment) return sendJson(res, 404, { error: 'The shipment for this receipt could not be found.' })

    const [{ data: profile, error: profileError }, { data: business, error: businessError }, { data: addresses, error: addressError }] = await Promise.all([
      admin.from('profiles').select('full_name,phone').eq('id', user.id).maybeSingle(),
      admin.from('business_profiles').select('business_name,business_type,city,address').eq('owner_id', user.id).maybeSingle(),
      admin.from('shipment_addresses').select('pickup_address,delivery_address').eq('shipment_id', shipment.id).maybeSingle(),
    ])
    if (profileError) throw profileError
    if (businessError) throw businessError
    if (addressError) throw addressError

    const paidAt = new Date(payment.paid_at)
    const dateKey = Number.isNaN(paidAt.getTime()) ? 'PAY' : paidAt.toISOString().slice(0, 10).replaceAll('-', '')
    const referenceTail = String(payment.provider_reference || payment.id).replace(/[^A-Za-z0-9]/g, '').slice(-8).toUpperCase()
    return sendJson(res, 200, {
      receipt: {
        receiptNumber: 'TWL-' + dateKey + '-' + referenceTail,
        issuedAt: new Date().toISOString(),
        paidAt: payment.paid_at,
        currency: payment.currency,
        amountMinor: Number(payment.amount_minor),
        paymentProvider: 'Paystack',
        paymentReference: payment.provider_reference,
        transactionId: payment.provider_transaction_id,
        payer: {
          name: profile?.full_name || user.user_metadata?.full_name || 'Twale customer',
          email: user.email || '',
          phone: profile?.phone || '',
          businessName: business?.business_name || '',
          businessType: business?.business_type || '',
          businessCity: business?.city || '',
          businessAddress: business?.address || '',
        },
        shipment: {
          trackingCode: shipment.tracking_code,
          category: shipment.package_category,
          description: shipment.package_description || '',
          weightKg: shipment.weight_kg == null ? null : Number(shipment.weight_kg),
          originCity: shipment.origin_city,
          destinationCity: shipment.destination_city,
          pickupAddress: addresses?.pickup_address || shipment.origin_city,
          deliveryAddress: addresses?.delivery_address || shipment.destination_city,
        },
        status: 'PAID',
      },
    })
  } catch (error: any) {
    const status = Number(error?.status) || 500
    return sendJson(res, status, { error: status >= 500 ? 'Unable to prepare this receipt right now.' : error.message })
  }
}
