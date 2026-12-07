import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js'
import { createHmac, timingSafeEqual } from 'node:crypto'

export function getSupabaseServerConfig() {
  const url = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY
  if (!url || !supabaseKey) {
    throw new Error('Supabase server configuration is incomplete. Add the server-only Supabase secret in Vercel.')
  }
  return { url, supabaseKey }
}

export function getPaymentConfig() {
  const { url, supabaseKey } = getSupabaseServerConfig()
  const paystackKey = process.env.PAYSTACK_SECRET_KEY
  if (!paystackKey) {
    throw new Error('Paystack server configuration is incomplete. Add PAYSTACK_SECRET_KEY in Vercel.')
  }
  return { url, supabaseKey, paystackKey }
}

export function getAdminClient(): SupabaseClient {
  const { url, supabaseKey } = getSupabaseServerConfig()
  return createClient(url, supabaseKey, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  })
}

export async function authenticateRequest(req: any): Promise<{ admin: SupabaseClient; user: User }> {
  const header = String(req.headers?.authorization || '')
  const token = header.startsWith('Bearer ') ? header.slice(7) : ''
  if (!token) throw Object.assign(new Error('Sign in to continue.'), { status: 401 })
  const admin = getAdminClient()
  const { data, error } = await admin.auth.getUser(token)
  if (error || !data.user) throw Object.assign(new Error('Your session is invalid or expired. Sign in again.'), { status: 401 })
  return { admin, user: data.user }
}

export function sendJson(res: any, status: number, body: Record<string, unknown>) {
  res.setHeader('Cache-Control', 'private, no-store, max-age=0, must-revalidate')
  res.setHeader('Pragma', 'no-cache')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.status(status).setHeader('Content-Type', 'application/json; charset=utf-8').send(JSON.stringify(body))
}

export function safeAppOrigin(_req: any): string {
  const configured = process.env.TWALE_APP_URL || 'https://twale-showcase-ridea1.vercel.app'
  try {
    const url = new URL(configured)
    const host = url.hostname.toLowerCase()
    if (url.protocol === 'https:' && (host === 'twale.ng' || host === 'www.twale.ng' || host.endsWith('.vercel.app'))) return url.origin
  } catch {
    // Fall through to the known Vercel project alias.
  }
  return 'https://twale-showcase-ridea1.vercel.app'
}

export async function paystackRequest(path: string, secret: string, init?: RequestInit) {
  const response = await fetch('https://api.paystack.co' + path, {
    ...init,
    headers: {
      Authorization: 'Bearer ' + secret,
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  })
  const payload = await response.json().catch(() => ({}))
  if (!response.ok || payload?.status !== true) {
    throw new Error(payload?.message || 'Paystack could not complete the request.')
  }
  return payload.data
}

export async function applyVerifiedPayment(admin: SupabaseClient, payment: any, transaction: any) {
  if (transaction.status !== 'success') return { paid: false, alreadyPaid: payment.status === 'success' }
  if (String(transaction.reference) !== String(payment.provider_reference) ||
      Number(transaction.amount) !== Number(payment.amount_minor) ||
      String(transaction.currency).toUpperCase() !== String(payment.currency).trim().toUpperCase()) {
    throw new Error('The verified Paystack transaction does not match the saved shipment payment.')
  }

  const now = new Date().toISOString()
  let alreadyPaid = payment.status === 'success'
  if (!alreadyPaid) {
    const { data: updated, error } = await admin.from('payment_records')
      .update({
        status: 'success',
        paid_at: transaction.paid_at || now,
        provider_transaction_id: transaction.id == null ? null : String(transaction.id),
        checkout_url: null,
        failure_reason: null,
        updated_at: now,
      })
      .eq('id', payment.id)
      .in('status', ['pending', 'failed', 'abandoned'])
      .select('id')
      .maybeSingle()
    if (error) throw error
    if (!updated) {
      const { data: current, error: readError } = await admin.from('payment_records')
        .select('status').eq('id', payment.id).single()
      if (readError) throw readError
      if (current.status !== 'success') throw new Error('This payment is no longer pending and has not been confirmed.')
      alreadyPaid = true
    }
  }

  const { data: shipment, error: shipmentError } = await admin.from('shipments')
    .select('id,status').eq('id', payment.shipment_id).single()
  if (shipmentError) throw shipmentError

  if (shipment.status === 'awaiting_payment' || shipment.status === 'quoted') {
    const { data: changed, error: updateShipmentError } = await admin.from('shipments')
      .update({ status: 'ready_for_matching', updated_at: now })
      .eq('id', shipment.id)
      .in('status', ['awaiting_payment', 'quoted'])
      .select('id')
      .maybeSingle()
    if (updateShipmentError) throw updateShipmentError
    if (changed) {
      const { error: eventError } = await admin.from('shipment_events').insert({
        shipment_id: shipment.id,
        actor_id: payment.payer_id,
        event_type: 'payment_confirmed',
        description: 'Payment confirmed by Paystack. Shipment is ready for driver matching.',
      })
      if (eventError) throw eventError
    }
  }
  return { paid: true, alreadyPaid }
}

export function verifyPaystackSignature(rawBody: Buffer, signature: string, secret: string): boolean {
  if (!signature || !/^[a-f0-9]{128}$/i.test(signature)) return false
  const expected = createHmac('sha512', secret).update(rawBody).digest()
  const supplied = Buffer.from(signature, 'hex')
  return supplied.length === expected.length && timingSafeEqual(supplied, expected)
}

export async function readRawBody(req: any): Promise<Buffer> {
  if (Buffer.isBuffer(req.rawBody)) return req.rawBody
  if (typeof req.rawBody === 'string') return Buffer.from(req.rawBody)
  return await new Promise<Buffer>((resolve, reject) => {
    const chunks: Buffer[] = []
    req.on('data', (chunk: Buffer | string) => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)))
    req.on('end', () => resolve(Buffer.concat(chunks)))
    req.on('error', reject)
  })
}
