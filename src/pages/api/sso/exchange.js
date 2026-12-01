import {enforceRateLimit} from '../../../server/rateLimit';
import { consumeAuthorizationCode } from '../../../server/authorizationCode';
import { getApplication, validCallback, verifyClientSecret } from '../../../server/apps';
import { evaluateEntitlement } from '../../../server/entitlements';
const {validateAuthorizationRecord}=require('../../../server/ssoPolicy.cjs');
import { greywolf } from '../../../server/greywolf';
import { getFirestore } from 'firebase-admin/firestore';
export default async function handler(req,res) {
 if(req.method!=='POST') return res.status(405).end();
 if(!await enforceRateLimit(req,'sso-exchange',60,60))return res.status(429).json({error:'rate_limited'});
 try {
  const {code,applicationId,redirectUri}=req.body||{};
  const app=await getApplication(applicationId);
  const secret=(req.headers.authorization||'').replace(/^Bearer /,'');
  if(!app||!app.enabled||!app.clientSecretHash||!verifyClientSecret(secret,app.clientSecretHash)||!validCallback(app,redirectUri))
   return res.status(401).json({error:'invalid_client'});
  const record=await consumeAuthorizationCode(code);
  const codeCheck=validateAuthorizationRecord(record,{applicationId,redirectUri});
  if(!codeCheck.valid) return res.status(400).json({error:codeCheck.reason});
  const access=await evaluateEntitlement(record.uid,applicationId);
  if(!access.allowed) return res.status(403).json({error:'entitlement_revoked'});
  const issued=await greywolf.issue({firebaseUid:record.uid,applicationId,email:record.email,entitlements:access.grants});
  return res.json({subject:record.uid,email:record.email,token:issued.token,expiresAt:issued.expiresAt});
 } catch(e) { return res.status(503).json({error:'issuer_unavailable'}); }
}
