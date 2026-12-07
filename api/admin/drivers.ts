import { authenticateTwaleAdmin } from '../../server/admin'
import { sendJson } from '../../server/payments'

export default async function handler(req: any, res: any) {
  if (req.method !== 'GET') return sendJson(res, 405, { error: 'Method not allowed.' })
  try {
    const { admin } = await authenticateTwaleAdmin(req)
    const { data: drivers, error } = await admin.from('driver_profiles')
      .select('user_id,legal_name,vehicle_type,verification_status')
      .eq('verification_status', 'verified')
      .order('legal_name', { ascending: true })
      .limit(200)
    if (error) throw error
    const ids = (drivers || []).map((driver: any) => driver.user_id)
    const { data: profiles, error: profileError } = ids.length
      ? await admin.from('profiles').select('id,full_name').in('id', ids).eq('account_type', 'driver')
      : { data: [], error: null }
    if (profileError) throw profileError
    const names = new Map((profiles || []).map((profile: any) => [profile.id, profile.full_name]))
    return sendJson(res, 200, {
      drivers: (drivers || []).filter((driver: any) => names.has(driver.user_id)).map((driver: any) => ({
        id: driver.user_id,
        name: driver.legal_name || names.get(driver.user_id) || 'Verified driver',
        vehicleType: driver.vehicle_type,
        verificationStatus: driver.verification_status,
      })),
    })
  } catch (error: any) {
    const status = Number(error?.status) || 500
    return sendJson(res, status, { error: status >= 500 ? 'Unable to load verified drivers.' : error.message })
  }
}
