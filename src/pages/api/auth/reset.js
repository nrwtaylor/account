import {enforceRateLimit} from '../../../server/rateLimit';
import { resetPassword } from '../../../server/firebaseIdentity';
export default async function handler(req,res) {
 if(req.method!=='POST') return res.status(405).end();
 if(!await enforceRateLimit(req,'reset',5,300)) return res.status(429).json({error:'rate_limited'});
 try { if(typeof req.body?.email!=='string') return res.status(400).json({error:'invalid_input'}); await resetPassword(req.body.email.trim().toLowerCase()); return res.status(200).json({ok:true}); }
 catch(e) { return res.status(200).json({ok:true}); } // Avoid account enumeration.
}
