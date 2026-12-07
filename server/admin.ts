import { authenticateRequest } from './payments'

export async function authenticateTwaleAdmin(req: any) {
  const { admin, user } = await authenticateRequest(req)
  const allowed = String(process.env.TWALE_ADMIN_EMAILS || '')
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean)
  const email = String(user.email || '').trim().toLowerCase()
  if (!email || !user.email_confirmed_at || !allowed.includes(email)) {
    throw Object.assign(new Error('This account is not authorized for Twale operations.'), { status: 403 })
  }
  return { admin, user }
}
