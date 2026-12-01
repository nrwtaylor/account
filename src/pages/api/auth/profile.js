import { requireSession, bearer, updateSession } from '../../../server/session';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { changeEmail, changePassword, sendVerification, lookupAccount } from '../../../server/firebaseIdentity';
export default async function handler(req,res) {
 const s=await requireSession(req,res); if(!s) return;
 try {
  const db=getFirestore(), ref=db.collection('users').doc(s.uid);
  if(req.method==='GET') { const [d,identity]=await Promise.all([ref.get(),lookupAccount(s.firebaseIdToken)]),data=d.data()||{}; return res.json({email:s.email,name:data.name||'',displayName:data.displayName||'',preferences:data.preferences||{},emailVerified:!!identity.users?.[0]?.emailVerified,createdAt:data.createdAt?.toDate?.().toISOString()||null,updatedAt:data.updatedAt?.toDate?.().toISOString()||null}); }
  if(req.method!=='PATCH') return res.status(405).end();
  const {name,displayName,preferences,email,password}=req.body||{};
  if(email!==undefined&&typeof email!=='string')return res.status(400).json({error:'invalid_email'});
  if(password!==undefined&&typeof password!=='string')return res.status(400).json({error:'invalid_password'});
  if(email&&password)return res.status(400).json({error:'change_email_and_password_separately'});
  const patch={updatedAt:FieldValue.serverTimestamp()};
  if(name!==undefined) { if(typeof name!=='string'||name.trim().length>144) return res.status(400).json({error:'invalid_name'}); patch.name=name.trim(); }
  if(displayName!==undefined) { if(typeof displayName!=='string'||displayName.trim().length>80) return res.status(400).json({error:'invalid_display_name'}); patch.displayName=displayName.trim(); }
  if(preferences!==undefined) patch.preferences={productUpdates:!!preferences.productUpdates,securityAlerts:true};
  if(email) { const result=await changeEmail(s.firebaseIdToken,email.trim().toLowerCase()); patch.email=result.email; patch.emailVerified=false; await sendVerification(result.idToken); await updateSession(bearer(req),{email:result.email,firebaseIdToken:result.idToken,firebaseRefreshToken:result.refreshToken}); }
  if(password) { if(password.length<8||password.length>128) return res.status(400).json({error:'invalid_password'}); const result=await changePassword(s.firebaseIdToken,password); await updateSession(bearer(req),{firebaseIdToken:result.idToken,firebaseRefreshToken:result.refreshToken}); }
  await ref.set(patch,{merge:true});
  return res.json({ok:true});
 } catch(e) { return res.status(400).json({error:e.code||'profile_update_failed',message:e.message}); }
}
