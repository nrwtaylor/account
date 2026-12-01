import {enforceRateLimit} from '../../../server/rateLimit';
import { signUp, sendVerification } from '../../../server/firebaseIdentity';
import { createSession } from '../../../server/session';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { verifyFirebaseToken } from '../../../server/firebaseIdentity';
export default async function handler(req,res) {
 if(req.method!=='POST') return res.status(405).end();
 if(!await enforceRateLimit(req,'register',5,300)) return res.status(429).json({error:'rate_limited'});
 try {
  const {email,password,name}=req.body||{};
  if(typeof email!=='string'||email.length>254||typeof password!=='string'||password.length<8||password.length>128||(name!==undefined&&(typeof name!=='string'||name.trim().length>144))) return res.status(400).json({error:'invalid_input'});
  const auth=await signUp(email.trim().toLowerCase(),password);
  const decoded=await verifyFirebaseToken(auth.idToken);
  const db=getFirestore();
  await db.collection('users').doc(decoded.uid).set({email:auth.email,name:typeof name==='string'?name.trim().slice(0,144):'',displayName:typeof name==='string'?name.trim().slice(0,80):'',createdAt:FieldValue.serverTimestamp(),updatedAt:FieldValue.serverTimestamp(),emailVerified:false,preferences:{productUpdates:false}}, {merge:true});
  await sendVerification(auth.idToken);
  await db.collection('auditEvents').add({type:'auth.register',userId:decoded.uid,createdAt:FieldValue.serverTimestamp()});
  const session=await createSession({uid:decoded.uid,email:auth.email,firebaseIdToken:auth.idToken,firebaseRefreshToken:auth.refreshToken});
  return res.status(201).json({session:session.handle,expiresAt:session.expiresAt,user:{uid:decoded.uid,email:auth.email,emailVerified:false,name:name||''}});
 } catch(e) { return res.status(400).json({error:e.code||'registration_failed',message:e.message}); }
}
