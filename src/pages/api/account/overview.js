import { requireSession } from '../../../server/session';
import { getFirestore } from 'firebase-admin/firestore';
import {lookupAccount} from '../../../server/firebaseIdentity';
export default async function handler(req,res) {
 const s=await requireSession(req,res); if(!s) return;
 if(req.method!=='GET') return res.status(405).end();
 try {
  const db=getFirestore();
  const [u,subs,apps,identity]=await Promise.all([
   db.collection('users').doc(s.uid).get(),
   db.collection('subscriptions').where('userId','==',s.uid).get(),
   db.collection('entitlements').where('userId','==',s.uid).get(),
   lookupAccount(s.firebaseIdToken)
  ]);
  const user=u.data()||{};
  return res.json({profile:{name:user.name||'',displayName:user.displayName||'',email:s.email,createdAt:user.createdAt?.toDate?.().toISOString()||null,emailVerified:!!identity.users?.[0]?.emailVerified},subscriptions:subs.docs.map(d=>{const x=d.data();return {id:d.id,planId:x.planId,status:x.status,startDate:x.startDate,endDate:x.endDate};}),entitlements:apps.docs.map(d=>{const x=d.data();return {applicationId:x.applicationId,entitlement:x.entitlement,status:x.status,source:x.source,expiresAt:x.expiresAt?.toDate?.().toISOString()||null};})});
 } catch(e) { return res.status(503).json({error:'overview_unavailable'}); }
}
