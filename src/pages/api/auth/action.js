import {enforceRateLimit} from '../../../server/rateLimit';
import {applyEmailActionCode,completePasswordReset} from '../../../server/firebaseIdentity';
import {getAdminDb} from '../../../server/admin';
export default async function handler(req,res){
 if(req.method!=='POST')return res.status(405).end();
 if(!await enforceRateLimit(req,'firebase-action',10,60))return res.status(429).json({error:'rate_limited'});
 try{const {mode,oobCode,password}=req.body||{};if(!oobCode)return res.status(400).json({error:'invalid_action_code'});
 if(mode==='verifyEmail'){const result=await applyEmailActionCode(oobCode);if(result.localId)await getAdminDb().collection('users').doc(result.localId).set({email:result.email,emailVerified:true,updatedAt:new Date()},{merge:true});return res.json({ok:true});}
 if(mode==='resetPassword'){if(typeof password!=='string'||password.length<8)return res.status(400).json({error:'invalid_password'});await completePasswordReset(oobCode,password);return res.json({ok:true});}
 return res.status(400).json({error:'unsupported_action'});
 }catch(e){return res.status(400).json({error:'invalid_or_expired_action_code'});}
}
