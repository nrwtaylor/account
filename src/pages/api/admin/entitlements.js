import {requireSession} from '../../../server/session';
import {getAdminDb} from '../../../server/admin';
export default async function handler(req,res){
 const s=await requireSession(req,res);if(!s)return;
 const db=getAdminDb(),adminDoc=await db.collection('admins').doc(s.uid).get();
 if(!adminDoc.exists)return res.status(403).json({error:'admin_required'});
 if(req.method!=='POST')return res.status(405).end();
 const {userId,applicationId,entitlement,expiresAt}=req.body||{};
 if(typeof userId!=='string'||!userId||typeof applicationId!=='string'||!applicationId||typeof entitlement!=='string'||!entitlement||entitlement.length>100)return res.status(400).json({error:'invalid_grant'});
 if(expiresAt!==undefined&&expiresAt!==null&&!Number.isFinite(Date.parse(expiresAt)))return res.status(400).json({error:'invalid_expiry'});
 const app=await db.collection('applications').doc(applicationId).get();if(!app.exists||app.data()?.enabled!==true)return res.status(404).json({error:'application_not_found'});
 const ref=await db.collection('entitlements').add({userId,applicationId,entitlement,status:'active',source:'admin',expiresAt:expiresAt?new Date(expiresAt):null,grantedBy:s.uid,createdAt:new Date()});
 await db.collection('auditEvents').add({type:'entitlement.granted',actorUid:s.uid,userId,applicationId,entitlement,grantId:ref.id,createdAt:new Date()});
 return res.status(201).json({id:ref.id});
}
