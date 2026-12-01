import {enforceRateLimit} from '../../../server/rateLimit';
import { signIn, lookupAccount } from '../../../server/firebaseIdentity';
import { createSession } from '../../../server/session';
import {getAdminDb} from '../../../server/admin';
import { verifyFirebaseToken } from '../../../server/firebaseIdentity';
export default async function handler(req,res) {
 if(req.method!=='POST') return res.status(405).end();
 if(!await enforceRateLimit(req,'login',10,300)) return res.status(429).json({error:'rate_limited'});
 try {
  const {email,password}=req.body||{};
  if(typeof email!=='string'||email.length>254||typeof password!=='string'||password.length>128) return res.status(400).json({error:'invalid_input'});
  const auth=await signIn(email.trim().toLowerCase(),password);
  const decoded=await verifyFirebaseToken(auth.idToken);
  const account=await lookupAccount(auth.idToken);
  const user=account.users?.[0]||{};
  await (await import('firebase-admin')).default.firestore().collection('auditEvents').add({type:'auth.login',userId:decoded.uid,createdAt:new Date()});
  const profileRef=getAdminDb().collection('users').doc(decoded.uid);
  const profile=await profileRef.get();
  if(!profile.exists) await profileRef.set({email:user.email||email,name:user.displayName||'',displayName:user.displayName||'',createdAt:new Date(),updatedAt:new Date(),emailVerified:!!user.emailVerified,preferences:{productUpdates:false}},{merge:true});
  else if(user.email&&profile.data()?.email!==user.email) await profileRef.set({email:user.email,updatedAt:new Date()},{merge:true});
  const profileData=(await profileRef.get()).data()||{};
  const session=await createSession({uid:decoded.uid,email:user.email||email,firebaseIdToken:auth.idToken,firebaseRefreshToken:auth.refreshToken});
  return res.status(200).json({session:session.handle,expiresAt:session.expiresAt,user:{uid:decoded.uid,email:user.email||email,emailVerified:!!user.emailVerified,name:profileData.name||user.displayName||'',displayName:profileData.displayName||''}});
 } catch(e) { return res.status(401).json({error:e.code||'login_failed',message:e.message}); }
}
