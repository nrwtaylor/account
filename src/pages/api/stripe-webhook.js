const getRawBody = require('raw-body');
const stripe = require('./_stripe.js');
const { getUserByCustomerId, updateUserByCustomerId } = require('./_db.js');
const firebaseAdmin = require('./_firebase.js');
export const config = { api: { bodyParser: false } };

export default async function stripeWebhook(req,res) {
 if(req.method!=='POST') return res.status(405).end();
 let event;
 try {
  const raw=await getRawBody(req);
  event=stripe.webhooks.constructEvent(raw,req.headers['stripe-signature'],process.env.STRIPE_WEBHOOK_SECRET);
 } catch(e) { return res.status(400).send(`Webhook signature verification failed: ${e.message}`); }
 const db=firebaseAdmin.firestore(), receipt=db.collection('stripeWebhookEvents').doc(event.id);
 let claimed=false;
 try {
  await db.runTransaction(async tx=>{
   const snap=await tx.get(receipt);
   if(snap.exists) {
    const prior=snap.data();
    if(prior.status==='processed') throw Object.assign(new Error('duplicate_processed'),{duplicate:true});
    const received=prior.receivedAt?.toDate?.().getTime?.() || 0;
    if(prior.status!=='failed' && Date.now()-received<5*60*1000) throw Object.assign(new Error('event_processing'),{processing:true});
    tx.set(receipt,{type:event.type,status:'processing',receivedAt:firebaseAdmin.firestore.FieldValue.serverTimestamp()},{merge:true});
   } else tx.create(receipt,{type:event.type,status:'processing',receivedAt:firebaseAdmin.firestore.FieldValue.serverTimestamp()});
   claimed=true;
  });
 } catch(e) {
  if(e.duplicate) return res.status(200).json({received:true,duplicate:true});
  if(e.processing) return res.status(409).json({error:'event_processing'});
  console.error('Stripe webhook claim failed',{eventId:event.id});
  return res.status(503).json({error:'webhook_claim_failed'});
 }
 try {
  const object=event.data.object;
  const updateCustomer=async(customer,patch)=>{
   const user=await getUserByCustomerId(customer);
   if(!user) throw new Error('Stripe customer is not mapped to an Account user');
   await updateUserByCustomerId(customer,patch);
   return user;
  };
  switch(event.type) {
   case 'checkout.session.completed': {
    if(object.mode==='subscription' && object.subscription) {
     const subscription=await stripe.subscriptions.retrieve(object.subscription);
     const user=await updateCustomer(object.customer,{stripeSubscriptionId:subscription.id,stripePriceId:subscription.items.data[0]?.price.id,stripeSubscriptionStatus:subscription.status});
     await db.collection('subscriptions').doc(subscription.id).set({userId:user.id,stripeCustomerId:object.customer,stripeSubscriptionId:subscription.id,planId:subscription.items.data[0]?.price.id,status:subscription.status,startDate:subscription.current_period_start,endDate:subscription.current_period_end,cancelAtPeriodEnd:subscription.cancel_at_period_end,updatedAt:firebaseAdmin.firestore.FieldValue.serverTimestamp()},{merge:true});
    }
    break;
   }
   case 'customer.subscription.created':
   case 'customer.subscription.updated':
   case 'customer.subscription.deleted': {
    const sub=object, user=await updateCustomer(sub.customer,{stripeSubscriptionId:sub.id,stripePriceId:sub.items.data[0]?.price.id,stripeSubscriptionStatus:sub.status});
    await db.collection('subscriptions').doc(sub.id).set({userId:user.id,stripeCustomerId:sub.customer,stripeSubscriptionId:sub.id,planId:sub.items.data[0]?.price.id,status:sub.status,startDate:sub.current_period_start,endDate:sub.current_period_end,cancelAtPeriodEnd:sub.cancel_at_period_end,updatedAt:firebaseAdmin.firestore.FieldValue.serverTimestamp()},{merge:true});
    break;
   }
   case 'invoice.paid':
    if(object.amount_due>0) {
     await updateCustomer(object.customer,{stripeSubscriptionStatus:'active'});
     if(object.subscription) await db.collection('subscriptions').doc(object.subscription).set({status:'active',updatedAt:firebaseAdmin.firestore.FieldValue.serverTimestamp()},{merge:true});
    }
    break;
   case 'invoice.payment_failed':
    await updateCustomer(object.customer,{stripeSubscriptionStatus:'past_due'});
    if(object.subscription) await db.collection('subscriptions').doc(object.subscription).set({status:'past_due',updatedAt:firebaseAdmin.firestore.FieldValue.serverTimestamp()},{merge:true});
    break;
   default: break;
  }
  await receipt.set({status:'processed',processedAt:firebaseAdmin.firestore.FieldValue.serverTimestamp()},{merge:true});
  return res.status(200).json({received:true});
 } catch(e) {
  if(claimed) await receipt.set({status:'failed',failedAt:firebaseAdmin.firestore.FieldValue.serverTimestamp()},{merge:true}).catch(()=>{});
  console.error('Stripe webhook processing failed', {eventId:event.id,type:event.type,code:e.code||'processing_error'});
  return res.status(500).json({error:'webhook_processing_failed'});
 }

}
