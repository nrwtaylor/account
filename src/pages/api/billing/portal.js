import {enforceRateLimit} from '../../../server/rateLimit';
import requireAuth from '../_require-auth';
import stripe from '../_stripe';
import {getUser} from '../_db';
import {accountUrl} from '../../../server/env';
export default requireAuth(async(req,res)=>{
 if(req.method!=='POST')return res.status(405).end();
 if(!await enforceRateLimit(req,'billing-portal',20,60))return res.status(429).json({error:'rate_limited'});
 try{const user=await getUser(req.user.uid);if(!user?.stripeCustomerId)return res.status(404).json({error:'billing_customer_not_found'});
 const base=accountUrl();const path=process.env.NEXT_PUBLIC_ACCOUNT_BASE_PATH||'/account';
 const session=await stripe.billingPortal.sessions.create({customer:user.stripeCustomerId,return_url:`${base}${path}/settings/billing`});
 return res.json({url:session.url});
 }catch(e){console.error('billing portal creation failed',{code:e.code||'stripe_error'});return res.status(502).json({error:'billing_portal_unavailable'});}
});
