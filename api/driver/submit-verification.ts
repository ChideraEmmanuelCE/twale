import { authenticateRequest, getAdminClient, sendJson } from '../../server/payments'
const types=['identity','vehicle','license'] as const
export default async function handler(req:any,res:any) {
 if(req.method!=='POST') return sendJson(res,405,{error:'Method not allowed.'})
 try {
  const {user}=await authenticateRequest(req);const admin=getAdminClient()
  const [{data:profile,error:pe},{data:driver,error:de}]=await Promise.all([
   admin.from('profiles').select('account_type').eq('id',user.id).maybeSingle(),
   admin.from('driver_profiles').select('user_id,verification_status').eq('user_id',user.id).maybeSingle()
  ])
  if(pe)throw pe;if(de)throw de
  if(profile?.account_type!=='driver'||!driver)return sendJson(res,403,{error:'A driver account is required.'})
  if(driver.verification_status==='verified')return sendJson(res,409,{error:'Your driver account is already verified.'})
  const paths=req.body?.documents||{}
  const expected=Object.fromEntries(types.map(type=>[type,String(paths[type]||'')]))
  for(const type of types){
   const path=expected[type]
   if(!path.startsWith(user.id+'/'+type+'/')||path.length>500)return sendJson(res,400,{error:'Upload all three required verification documents.'})
   const folder=user.id+'/'+type, name=path.slice(folder.length+1)
   const {data,error}=await admin.storage.from('driver-verification').list(folder,{search:name,limit:10})
   if(error)throw error
   if(!(data||[]).some((item:any)=>item.name===name&&item.id))return sendJson(res,400,{error:'One or more documents have not finished uploading.'})
  }
  const now=new Date().toISOString()
  const {error:statusError}=await admin.from('driver_profiles').update({verification_status:'pending'}).eq('user_id',user.id)
  if(statusError)throw statusError
  const {error}=await admin.from('driver_verification_submissions').insert({
   driver_id:user.id,identity_document_path:expected.identity,vehicle_document_path:expected.vehicle,driver_license_path:expected.license,
   status:'pending',rejection_reason:null,submitted_at:now,updated_at:now
  })
  if(error){if(String(error.code)==='23505')return sendJson(res,409,{error:'A verification submission already exists. Contact Operations to update it.'});throw error}
  return sendJson(res,200,{ok:true,status:'pending',message:'Documents submitted for Operations review.'})
 }catch(error:any){const status=Number(error?.status)||500;return sendJson(res,status,{error:status>=500?'Unable to submit verification documents.':error.message})}
}
