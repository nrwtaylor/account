import {enforceRateLimit} from '../../../server/rateLimit';
import { requireSession } from '../../../server/session';
import { getApplication, validCallback } from '../../../server/apps';
import { evaluateEntitlement } from '../../../server/entitlements';
import { issueAuthorizationCode } from '../../../server/authorizationCode';
import {lookupAccount} from '../../../server/firebaseIdentity';
export default async function handler(req,res) {
 const s=await requireSession(req,res); if(!s) return;
 if(req.method!=='POST') return res.status(405).end();
 if(!await enforceRateLimit(req,'sso-authorize',20,60))return res.status(429).json({error:'rate_limited'});
 try {
  const {applicationId,redirectUri}=req.body||{};
  const app=await getApplication(applicationId);
  if(!app||!app.enabled||!validCallback(app,redirectUri)) return res.status(400).json({error:'invalid_application_or_redirect'});
  const identity=await lookupAccount(s.firebaseIdToken);
  if(!identity.users?.[0]?.emailVerified)return res.status(403).json({error:'email_verification_required'});
  const access=await evaluateEntitlement(s.uid,applicationId);
  if(!access.allowed) return res.status(403).json({error:'entitlement_required'});
  const code=await issueAuthorizationCode({uid:s.uid,applicationId,redirectUri,email:s.email});
  return res.json({code,expiresIn:90});
 } catch(e) { return res.status(503).json({error:'authorization_unavailable'}); }
}
