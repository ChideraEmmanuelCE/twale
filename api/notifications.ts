import { authenticateRequest, getAdminClient, sendJson } from '../server/payments'

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export default async function handler(req: any, res: any) {
  try {
    const { user } = await authenticateRequest(req)
    const admin = getAdminClient()

    if (req.method === 'GET') {
      const { data, error } = await admin.from('user_notifications')
        .select('id,category,title,message,reference_type,reference_id,created_at,read_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(50)
      if (error) throw error

      const { count, error: countError } = await admin.from('user_notifications')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .is('read_at', null)
      if (countError) throw countError
      return sendJson(res, 200, { notifications: data || [], unreadCount: count || 0 })
    }

    if (req.method === 'POST') {
      const action = String(req.body?.action || '')
      const now = new Date().toISOString()
      if (action === 'mark-all-read') {
        const { error } = await admin.from('user_notifications')
          .update({ read_at: now })
          .eq('user_id', user.id)
          .is('read_at', null)
        if (error) throw error
        return sendJson(res, 200, { ok: true })
      }
      if (action === 'mark-read') {
        const notificationId = String(req.body?.notificationId || '')
        if (!uuid.test(notificationId)) return sendJson(res, 400, { error: 'A valid notification is required.' })
        const { data, error } = await admin.from('user_notifications')
          .update({ read_at: now })
          .eq('id', notificationId)
          .eq('user_id', user.id)
          .is('read_at', null)
          .select('id')
          .maybeSingle()
        if (error) throw error
        return sendJson(res, 200, { ok: true, updated: !!data })
      }
      return sendJson(res, 400, { error: 'Unknown notification action.' })
    }

    return sendJson(res, 405, { error: 'Method not allowed.' })
  } catch (error: any) {
    const status = Number(error?.status) || 500
    return sendJson(res, status, { error: status >= 500 ? 'Unable to load notifications.' : error.message })
  }
}
