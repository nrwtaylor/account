import {requireSession} from '../../../server/session';
import {getAdminDb} from '../../../server/admin';
export default async function handler(req,res){
 const session=await requireSession(req,res);if(!session)return;
 const db=getAdminDb(),adminDoc=await db.collection('admins').doc(session.uid).get();
 if(!adminDoc.exists)return res.status(403).json({error:'admin_required'});
 try{
  if(req.method==='GET'){const snap=await db.collection('applications').get();return res.json({applications:snap.docs.map(d=>({id:d.id,...d.data(),clientSecretHash:undefined}))});}
  if(req.method==='PATCH'){
   const {id,enabled,callbackUrls,logoutUrls,requiredEntitlements,requiredPriceIds,clientSecretHash}=req.body||{};
   if(typeof id!=='string')return res.status(400).json({error:'invalid_application_id'});
   const ref=db.collection('applications').doc(id),snap=await ref.get();
   if(!snap.exists)return res.status(404).json({error:'application_not_found'});
   const current=snap.data(),changes={updatedAt:new Date()};
   const validateUrls=(urls)=>Array.isArray(urls)&&urls.every(value=>{try{const u=new URL(value);return !u.username&&!u.password&&!u.hash&&u.origin===current.domain&&(u.protocol==='https:'||u.hostname==='localhost');}catch{return false;}});
   if(enabled!==undefined){if(typeof enabled!=='boolean')return res.status(400).json({error:'invalid_enabled'});changes.enabled=enabled;}
   if(callbackUrls!==undefined){if(!validateUrls(callbackUrls)||!callbackUrls.length)return res.status(400).json({error:'invalid_callback_urls'});changes.callbackUrls=callbackUrls;}
   if(logoutUrls!==undefined){if(!validateUrls(logoutUrls))return res.status(400).json({error:'invalid_logout_urls'});changes.logoutUrls=logoutUrls;}
   if(requiredEntitlements!==undefined){if(!Array.isArray(requiredEntitlements)||requiredEntitlements.some(x=>typeof x!=='string'))return res.status(400).json({error:'invalid_entitlements'});changes.requiredEntitlements=requiredEntitlements;}
   if(requiredPriceIds!==undefined){if(!Array.isArray(requiredPriceIds)||requiredPriceIds.some(x=>typeof x!=='string'))return res.status(400).json({error:'invalid_price_ids'});changes.requiredPriceIds=requiredPriceIds;}
   if(clientSecretHash!==undefined){if(typeof clientSecretHash!=='string'||! /^[a-f0-9]{64}$/i.test(clientSecretHash))return res.status(400).json({error:'invalid_client_secret_hash'});changes.clientSecretHash=clientSecretHash;}
   await ref.update(changes);
   await db.collection('auditEvents').add({type:'application.updated',actorUid:session.uid,applicationId:id,changes:Object.keys(changes),createdAt:new Date()});
   return res.json({ok:true});
  }
  if(req.method==='POST'){
   const {id,name,description,domain,callbackUrls=[],logoutUrls=[],requiredEntitlements=[],requiredPriceIds=[],clientSecretHash}=req.body||{};
   if(!/^[a-z0-9][a-z0-9_-]{2,63}$/.test(id||'')||typeof name!=='string'||!name.trim()||name.length>100||!Array.isArray(callbackUrls)||!callbackUrls.length||callbackUrls.length>10||!Array.isArray(requiredEntitlements)||requiredEntitlements.length>50||requiredEntitlements.some(x=>typeof x!=='string'||x.length>100)||!Array.isArray(requiredPriceIds)||requiredPriceIds.length>50||requiredPriceIds.some(x=>typeof x!=='string'||x.length>100)||typeof clientSecretHash!=='string'||! /^[a-f0-9]{64}$/i.test(clientSecretHash))return res.status(400).json({error:'invalid_application'});
   const parsedDomain=new URL(domain);
   if(parsedDomain.username||parsedDomain.password||parsedDomain.pathname!=='/'||parsedDomain.search||parsedDomain.hash)return res.status(400).json({error:'domain_must_be_origin'});
   if(parsedDomain.protocol!=='https:' && parsedDomain.hostname!=='localhost')return res.status(400).json({error:'https_required'});
   for(const callback of callbackUrls){const u=new URL(callback);if(u.username||u.password||u.hash)return res.status(400).json({error:'invalid_callback_url'});if(u.protocol!=='https:'&&u.hostname!=='localhost')return res.status(400).json({error:'https_callback_required'});if(u.origin!==parsedDomain.origin)return res.status(400).json({error:'callback_domain_mismatch'})};
   if(!Array.isArray(logoutUrls)||logoutUrls.some(value=>{try{const u=new URL(value);return !!u.username||!!u.password||!!u.hash||u.origin!==parsedDomain.origin||(u.protocol!=='https:'&&u.hostname!=='localhost');}catch{return true;}}))return res.status(400).json({error:'invalid_logout_url'});
   await db.collection('applications').doc(id).create({name:name.trim(),description:String(description||''),domain:parsedDomain.origin,callbackUrls,logoutUrls,requiredEntitlements,requiredPriceIds,enabled:true,clientSecretHash,createdAt:new Date()});
   await db.collection('auditEvents').add({type:'application.created',actorUid:session.uid,applicationId:id,createdAt:new Date()});
   return res.status(201).json({id,ok:true});
  }
  return res.status(405).end();
 }catch(e){return res.status(400).json({error:'application_operation_failed'});}
}
