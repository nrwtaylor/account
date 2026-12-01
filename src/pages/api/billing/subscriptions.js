import requireAuth from '../_require-auth';
import stripe from '../_stripe';
import {getUser} from '../_db';
export default requireAuth(async(req,res)=>{
 if(req.method!=='GET')return res.status(405).end();
 try{
  const user=await getUser(req.user.uid);
  if(!user?.stripeCustomerId)return res.json({subscriptions:[],paymentMethod:null});
  const [list,customer]=await Promise.all([
   stripe.subscriptions.list({customer:user.stripeCustomerId,status:'all',limit:100,expand:['data.items.data.price.product']}),
   stripe.customers.retrieve(user.stripeCustomerId,{expand:['invoice_settings.default_payment_method']})
  ]);
  const pm=customer.deleted?null:customer.invoice_settings?.default_payment_method;
  const paymentMethod=pm&&typeof pm==='object'?{brand:pm.card?.brand,last4:pm.card?.last4,expMonth:pm.card?.exp_month,expYear:pm.card?.exp_year}:null;
  const subscriptions=list.data.map(sub=>{
   const item=sub.items.data[0],price=item?.price,product=price?.product;
   return {id:sub.id,status:sub.status,product:product&&typeof product==='object'?product.name:null,priceId:price?.id,amount:price?.unit_amount,currency:price?.currency,interval:price?.recurring?.interval,intervalCount:price?.recurring?.interval_count,currentPeriodStart:sub.current_period_start,currentPeriodEnd:sub.current_period_end,trialStart:sub.trial_start,trialEnd:sub.trial_end,cancelAtPeriodEnd:sub.cancel_at_period_end,cancelAt:sub.cancel_at,canceledAt:sub.canceled_at};
  });
  return res.json({subscriptions,paymentMethod});
 }catch(e){console.error('subscription overview failed',{code:e.code||'stripe_error'});return res.status(502).json({error:'subscription_overview_unavailable'});}
});
