import { requireSession, revokeSession, bearer } from '../../../server/session';
import { lookupAccount } from '../../../server/firebaseIdentity';
import { getFirestore } from 'firebase-admin/firestore';
export default async function handler(req,res) {
 try {
  const session=await requireSession(req,res); if(!session) return;
  if(req.method==='DELETE') { const handle=bearer(req); await revokeSession(handle); await getFirestore().collection('auditEvents').add({type:'auth.logout',userId:session.uid,createdAt:new Date()}).catch(()=>{}); return res.status(200).json({ok:true}); }
  if(req.method!=='GET') return res.status(405).end();
  const [account,profile]=await Promise.all([lookupAccount(session.firebaseIdToken),getFirestore().collection('users').doc(session.uid).get()]);
  const authUser=account.users?.[0]||{}, p=profile.data()||{};
  return res.status(200).json({user:{uid:session.uid,email:authUser.email||session.email,emailVerified:!!authUser.emailVerified,name:p.name||authUser.displayName||'',displayName:p.displayName||'',createdAt:p.createdAt?.toDate?.().toISOString()||null,preferences:p.preferences||{}}});
 } catch(e) { return res.status(401).json({error:'session_invalid'}); }
}
