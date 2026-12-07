import { authenticateRequest, getAdminClient, sendJson } from '../../server/payments'
export default async function handler(req:any,res:any){
 if(req.method!=='GET')return sendJson(res,405,{error:'Method not allowed.'})
 try{const {user}=await authenticateRequest(req);const admin=getAdminClient()
 const {data:profile,error:pe}=await admin.from('profiles').select('account_type').eq('id',user.id).maybeSingle()
 if(pe)throw pe;if(profile?.account_type!=='driver')return sendJson(res,403,{error:'A driver account is required.'})
 const {data,error}=await admin.from('driver_verification_submissions').select('status,rejection_reason,submitted_at').eq('driver_id',user.id).order('submitted_at',{ascending:false}).limit(1).maybeSingle()
 if(error)throw error
 return sendJson(res,200,{status:data?.status||'not_submitted',rejectionReason:data?.rejection_reason||null,submittedAt:data?.submitted_at||null})
 }catch(error:any){const status=Number(error?.status)||500;return sendJson(res,status,{error:status>=500?'Unable to load verification status.':error.message})}
}
