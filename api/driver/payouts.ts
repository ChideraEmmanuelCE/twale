import { authenticateRequest, getAdminClient, sendJson } from '../../server/payments'
export default async function handler(req:any,res:any){
 if(req.method!=='GET')return sendJson(res,405,{error:'Method not allowed.'})
 try{const {user}=await authenticateRequest(req);const admin=getAdminClient()
 const {data:profile,error:pe}=await admin.from('profiles').select('account_type').eq('id',user.id).maybeSingle()
 if(pe)throw pe;if(profile?.account_type!=='driver')return sendJson(res,403,{error:'A driver account is required.'})
 const {data,error}=await admin.from('driver_payouts').select('id,shipment_id,amount_minor,currency,status,transfer_reference,paid_at,created_at,shipments(tracking_code,origin_city,destination_city)').eq('driver_id',user.id).order('created_at',{ascending:false}).limit(200)
 if(error)throw error
 return sendJson(res,200,{payouts:data||[]})
 }catch(error:any){const status=Number(error?.status)||500;return sendJson(res,status,{error:status>=500?'Unable to load payout history.':error.message})}
}
