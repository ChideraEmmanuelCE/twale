import { authenticateTwaleAdmin } from '../../server/admin'
import { getAdminClient, sendJson } from '../../server/payments'
export default async function handler(req:any,res:any) {
 try {
  const {admin,user}=await authenticateTwaleAdmin(req)
  if(req.method==='GET'){
   const {data:submissions,error}=await admin.from('driver_verification_submissions').select('id,driver_id,identity_document_path,vehicle_document_path,driver_license_path,status,rejection_reason,submitted_at').eq('status','pending').order('submitted_at',{ascending:true}).limit(100)
   if(error)throw error
   const ids=(submissions||[]).map((x:any)=>x.driver_id)
   const [{data:profiles,error:pe},{data:drivers,error:de}]=await Promise.all([
    ids.length?admin.from('profiles').select('id,full_name,phone').in('id',ids):Promise.resolve({data:[],error:null} as any),
    ids.length?admin.from('driver_profiles').select('user_id,legal_name,vehicle_type,verification_status').in('user_id',ids):Promise.resolve({data:[],error:null} as any)
   ])
   if(pe)throw pe;if(de)throw de
   const p=new Map((profiles||[]).map((x:any)=>[x.id,x])),d=new Map((drivers||[]).map((x:any)=>[x.user_id,x]))
   const result=[]
   for(const row of submissions||[]){
    const urls=await Promise.all([row.identity_document_path,row.vehicle_document_path,row.driver_license_path].map((path:string)=>admin.storage.from('driver-verification').createSignedUrl(path,300)))
    result.push({...row,profile:p.get(row.driver_id)||null,driver:d.get(row.driver_id)||null,documents:urls.map((x:any)=>x.data?.signedUrl||null)})
   }
   return sendJson(res,200,{submissions:result})
  }
  if(req.method==='POST'){
   const id=String(req.body?.submissionId||''),decision=String(req.body?.decision||''),reason=String(req.body?.reason||'').trim().slice(0,500)
   if(!/^[0-9a-f-]{36}$/i.test(id)||!['approve','reject'].includes(decision))return sendJson(res,400,{error:'A valid submission and review decision are required.'})
   if(decision==='reject'&&reason.length<5)return sendJson(res,400,{error:'Provide a clear reason for requesting updated documents.'})
   const {data:submission,error:se}=await admin.from('driver_verification_submissions').select('id,driver_id,status').eq('id',id).maybeSingle()
   if(se)throw se;if(!submission||submission.status!=='pending')return sendJson(res,409,{error:'This verification submission is no longer awaiting review.'})
   const now=new Date().toISOString(),approved=decision==='approve'
   const {error:ue}=await admin.from('driver_profiles').update({verification_status:approved?'verified':'rejected'}).eq('user_id',submission.driver_id)
   if(ue)throw ue
   const {error:re}=await admin.from('driver_verification_submissions').update({status:approved?'approved':'rejected',rejection_reason:approved?null:reason,reviewed_at:now,reviewed_by:user.id,updated_at:now}).eq('id',id).eq('status','pending')
   if(re)throw re
   return sendJson(res,200,{ok:true,status:approved?'verified':'rejected'})
  }
  return sendJson(res,405,{error:'Method not allowed.'})
 }catch(error:any){const status=Number(error?.status)||500;return sendJson(res,status,{error:status>=500?'Unable to process driver verification.':error.message})}
}
