import { requireSession } from '../../../server/session';
import { getFirestore } from 'firebase-admin/firestore';
import { evaluateEntitlement } from '../../../server/entitlements';
import {lookupAccount} from '../../../server/firebaseIdentity';
export default async function handler(req,res) {
 const s=await requireSession(req,res); if(!s) return;
 if(req.method!=='GET') return res.status(405).end();
 try {
  const identity=await lookupAccount(s.firebaseIdToken);
  if(!identity.users?.[0]?.emailVerified)return res.json({applications:[],verificationRequired:true});
  const db=getFirestore(), snap=await db.collection('applications').where('enabled','==',true).get();
  const visible=[];
  for(const d of snap.docs) {
   const a=d.data(), access=await evaluateEntitlement(s.uid,d.id);
   if(access.allowed) visible.push({id:d.id,name:a.name,description:a.description,domain:a.domain,access:true,entitlements:access.grants});
  }
  return res.json({applications:visible});
 } catch(e) { return res.status(503).json({error:'applications_unavailable'}); }
}
