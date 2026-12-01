import {enforceRateLimit} from '../../../server/rateLimit';
import {requireSession} from '../../../server/session';
import {sendVerification} from '../../../server/firebaseIdentity';
export default async function handler(req,res){const s=await requireSession(req,res);if(!s)return;if(req.method!=='POST')return res.status(405).end();if(!await enforceRateLimit(req,'verify-email',3,3600))return res.status(429).json({error:'rate_limited'});try{await sendVerification(s.firebaseIdToken);return res.json({ok:true});}catch(e){return res.status(400).json({error:'verification_send_failed'});}}
