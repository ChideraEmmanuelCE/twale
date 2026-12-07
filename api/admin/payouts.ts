import { authenticateTwaleAdmin } from '../../server/admin'
import { sendJson } from '../../server/payments'
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
export default async function handler(req:any,res:any){
 try{const {admin,user}=await authenticateTwaleAdmin(req)
 if(req.method==='GET'){
  const {data,error}=await admin.from('driver_payouts').select('id,driver_id,shipment_id,amount_minor,currency,status,transfer_reference,paid_at,created_at,shipments(tracking_code,origin_city,destination_city,status)').order('created_at',{ascending:false}).limit(200)
  if(error)throw error
  const ids=[...new Set((data||[]).map((row:any)=>row.driver_id))]
  const {data:profiles,error:profileError}=ids.length?await admin.from('profiles').select('id,full_name').in('id',ids):{data:[],error:null}
  if(profileError)throw profileError
  const names=new Map((profiles||[]).map((p:any)=>[p.id,p.full_name]))
  return sendJson(res,200,{payouts:(data||[]).map((row:any)=>({...row,driver_name:names.get(row.driver_id)||'Driver'}))})
 }
 if(req.method==='POST'){
  const action=String(req.body?.action||'create')
  if(action==='create'){
   const shipmentId=String(req.body?.shipmentId||''),amount=Number(req.body?.amountNaira)
   if(!uuid.test(shipmentId)||!Number.isSafeInteger(amount)||amount<1||amount>50000000)return sendJson(res,400,{error:'Enter a valid delivered shipment and payout amount in NGN.'})
   const {data:shipment,error:se}=await admin.from('shipments').select('id,assigned_driver_id,status').eq('id',shipmentId).maybeSingle()
   if(se)throw se;if(!shipment||shipment.status!=='delivered'||!shipment.assigned_driver_id)return sendJson(res,409,{error:'A payout can only be created for a completed delivery with an assigned driver.'})
   const {data:existing,error:ee}=await admin.from('driver_payouts').select('id').eq('shipment_id',shipmentId).maybeSingle()
   if(ee)throw ee;if(existing)return sendJson(res,409,{error:'A payout record already exists for this shipment.'})
   const {data,error}=await admin.from('driver_payouts').insert({driver_id:shipment.assigned_driver_id,shipment_id:shipmentId,amount_minor:amount*100,currency:'NGN',status:'pending',created_by:user.id}).select('id').single()
   if(error)throw error;return sendJson(res,200,{ok:true,payoutId:data.id})
  }
  if(action==='mark-paid'){
   const payoutId=String(req.body?.payoutId||''),reference=String(req.body?.transferReference||'').trim()
   if(!uuid.test(payoutId)||reference.length<5||reference.length>120)return sendJson(res,400,{error:'Enter the payout and bank transfer reference.'})
   const {data,error}=await admin.from('driver_payouts').update({status:'paid',transfer_reference:reference,paid_at:new Date().toISOString(),paid_by:user.id,updated_at:new Date().toISOString()}).eq('id',payoutId).eq('status','pending').select('id').maybeSingle()
   if(error)throw error;if(!data)return sendJson(res,409,{error:'This payout is no longer pending.'})
   return sendJson(res,200,{ok:true})
  }
  return sendJson(res,400,{error:'Unknown payout action.'})
 }
 return sendJson(res,405,{error:'Method not allowed.'})
 }catch(error:any){const status=Number(error?.status)||500;return sendJson(res,status,{error:status>=500?'Unable to update driver payouts.':error.message})}
}
