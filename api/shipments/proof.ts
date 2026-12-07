import { authenticateRequest, getAdminClient, sendJson } from '../../server/payments'
export default async function handler(req:any,res:any){
 if(req.method!=='GET')return sendJson(res,405,{error:'Method not allowed.'})
 try{const {user}=await authenticateRequest(req),shipmentId=String(req.query?.shipmentId||'')
 if(!/^[0-9a-f-]{36}$/i.test(shipmentId))return sendJson(res,400,{error:'A valid shipment is required.'})
 const admin=getAdminClient()
 const {data:shipment,error:se}=await admin.from('shipments').select('id,sender_id,assigned_driver_id').eq('id',shipmentId).maybeSingle()
 if(se)throw se;if(!shipment||![shipment.sender_id,shipment.assigned_driver_id].includes(user.id))return sendJson(res,404,{error:'Delivery proof not found for this account.'})
 const {data:proof,error}=await admin.from('delivery_proofs').select('recipient_name,photo_path,notes,delivered_at').eq('shipment_id',shipmentId).maybeSingle()
 if(error)throw error;if(!proof)return sendJson(res,404,{error:'No delivery proof has been submitted yet.'})
 const {data,error:storageError}=await admin.storage.from('delivery-proofs').createSignedUrl(proof.photo_path,300)
 if(storageError)throw storageError
 return sendJson(res,200,{proof:{recipientName:proof.recipient_name,notes:proof.notes,deliveredAt:proof.delivered_at,photoUrl:data.signedUrl}})
 }catch(error:any){const status=Number(error?.status)||500;return sendJson(res,status,{error:status>=500?'Unable to retrieve delivery proof.':error.message})}
}
