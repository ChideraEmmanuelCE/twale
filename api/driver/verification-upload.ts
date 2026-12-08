import { randomUUID } from 'node:crypto'
import { authenticateRequest, getAdminClient, sendJson } from '../../server/payments'
const extensions: Record<string,string> = {'image/jpeg':'jpg','image/png':'png','image/webp':'webp','application/pdf':'pdf'}
const types = new Set(['identity','vehicle','license'])
export default async function handler(req:any,res:any) {
 if(req.method!=='POST') return sendJson(res,405,{error:'Method not allowed.'})
 try {
  const {user}=await authenticateRequest(req)
  const documentType=String(req.body?.documentType||'')
  const contentType=String(req.body?.contentType||'').toLowerCase()
  const size=Number(req.body?.size)
  if(!types.has(documentType)||!extensions[contentType]||!Number.isFinite(size)||size<=0||size>5242880) return sendJson(res,400,{error:'Choose a supported document up to 5 MB.'})
  const admin=getAdminClient()
  const [{data:profile,error:pe},{data:driver,error:de}]=await Promise.all([
   admin.from('profiles').select('account_type').eq('id',user.id).maybeSingle(),
   admin.from('driver_profiles').select('user_id,verification_status').eq('user_id',user.id).maybeSingle()
  ])
  if(pe) throw pe;if(de) throw de
  if(profile?.account_type!=='driver'||!driver) return sendJson(res,403,{error:'A driver account is required.'})
  if(driver.verification_status==='verified') return sendJson(res,409,{error:'This driver account is already verified.'})
  const path=user.id+'/'+documentType+'/'+randomUUID()+'.'+extensions[contentType]
  const {data,error}=await admin.storage.from('driver-verification').createSignedUploadUrl(path,{upsert:false})
  if(error) throw error
  return sendJson(res,200,{path,token:data.token,bucket:'driver-verification'})
 } catch(error:any) {const status=Number(error?.status)||500;return sendJson(res,status,{error:status>=500?'Unable to prepare a secure document upload.':error.message})}
}
