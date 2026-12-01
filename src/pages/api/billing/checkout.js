import {enforceRateLimit} from '../../../server/rateLimit';
import requireAuth from '../_require-auth';
import stripe from '../_stripe';
import {getUser,updateUser} from '../_db';
import {accountUrl} from '../../../server/env';
export default requireAuth(async(req,res)=>{
 if(req.method!=='POST')return res.status(405).end();
 if(!await enforceRateLimit(req,'billing-checkout',10,60))return res.status(429).json({error:'rate_limited'});
 try{
  const {priceId}=req.body||{};
  const allowed=[process.env.STRIPE_PRICE_STARTER,process.env.STRIPE_PRICE_PRO,process.env.STRIPE_PRICE_BUSINESS].filter(Boolean);
  if(!priceId||!allowed.includes(priceId))return res.status(400).json({error:'price_not_configured'});
  const user=await getUser(req.user.uid);
  if(['active','trialing'].includes(user?.stripeSubscriptionStatus))return res.status(409).json({error:'active_subscription_exists',message:'Manage your current plan in the Stripe billing portal.'});
  let customerId=user?.stripeCustomerId;
  if(customerId){const current=await stripe.subscriptions.list({customer:customerId,status:'all',limit:100});if(current.data.some(sub=>['active','trialing'].includes(sub.status)))return res.status(409).json({error:'active_subscription_exists',message:'Manage your current plan in the Stripe billing portal.'});}
  if(!customerId){const c=await stripe.customers.create({email:req.user.email,metadata:{firebaseUid:req.user.uid}});customerId=c.id;await updateUser(req.user.uid,{stripeCustomerId:customerId});}
  const base=accountUrl();
  const session=await stripe.checkout.sessions.create({customer:customerId,mode:'subscription',line_items:[{price:priceId,quantity:1}],success_url:`${base}${process.env.NEXT_PUBLIC_ACCOUNT_BASE_PATH||'/account'}/settings/subscriptions?checkout=success`,cancel_url:`${base}${process.env.NEXT_PUBLIC_ACCOUNT_BASE_PATH||'/account'}/settings/subscriptions?checkout=cancelled`});
  return res.json({url:session.url,id:session.id});
 }catch(e){console.error('checkout session creation failed',{code:e.code||'stripe_error'});return res.status(502).json({error:'checkout_unavailable'});}
});
