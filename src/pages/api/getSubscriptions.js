const {getUser}=require('./_db.js');
const requireAuth=require('./_require-auth.js');
const stripe=require('./_stripe.js');
export default requireAuth(async(req,res)=>{
 if(req.method!=='GET'){res.setHeader('Allow','GET');return res.status(405).end();}
 try{
  const user=await getUser(req.user.uid);
  if(!user?.stripeCustomerId)return res.status(200).json({data:{subscriptions:[],ok:'OK'}});
  const list=await stripe.subscriptions.list({customer:user.stripeCustomerId,status:'all',limit:100});
  const result=list.data.flatMap(sub=>sub.items.data.map(item=>({price_id:item.price.id,subscriptionId:sub.id,subscriptionStatus:sub.status,itemId:item.price.metadata?.itemId||null,cancelAtPeriodEnd:sub.cancel_at_period_end,currentPeriodEnd:sub.current_period_end})));
  return res.status(200).json({data:{subscriptions:result,ok:'OK'}});
 }catch(error){console.error('subscription list failed',{code:error.code||'stripe_error'});return res.status(502).json({error:'subscription_list_unavailable'});}
});
