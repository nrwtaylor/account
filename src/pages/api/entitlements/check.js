import {enforceRateLimit} from '../../../server/rateLimit';
import {getApplication,verifyClientSecret} from '../../../server/apps';
import {evaluateEntitlement} from '../../../server/entitlements';
export default async function handler(req,res){
 if(req.method!=='POST')return res.status(405).end();
 if(!await enforceRateLimit(req,'entitlement-check',60,60))return res.status(429).json({error:'rate_limited'});
 try{
  const {applicationId,userId}=req.body||{};
  const app=await getApplication(applicationId);
  const secret=(req.headers.authorization||'').replace(/^Bearer /,'');
  if(!app||!app.enabled||!app.clientSecretHash||!verifyClientSecret(secret,app.clientSecretHash))return res.status(401).json({error:'invalid_client'});
  if(typeof userId!=='string'||!userId)return res.status(400).json({error:'invalid_user'});
  const decision=await evaluateEntitlement(userId,applicationId);
  return res.json(decision);
 }catch(e){return res.status(503).json({error:'entitlement_service_unavailable'});}
}
