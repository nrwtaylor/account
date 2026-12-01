function evaluatePolicy({application,user,grants=[],subscriptions=[],now=Date.now()}) {
 if(!application||application.enabled!==true)return {allowed:false,reason:'application_unavailable',grants:[]};
 if(['suspended','disabled','deleted'].includes(user?.status))return {allowed:false,reason:'account_unavailable',grants:[]};
 const active=grants.filter(g=>{
  if(g.status!=='active')return false;
  if(!g.expiresAt)return true;
  const expiry=typeof g.expiresAt.toMillis==='function'?g.expiresAt.toMillis():new Date(g.expiresAt).getTime();
  return Number.isFinite(expiry)&&expiry>now;
 });
 const keys=active.map(g=>g.entitlement);
 const adminGrant=active.some(g=>g.source==='admin');
 const activePrices=subscriptions.filter(s=>['active','trialing'].includes(s.status)).map(s=>s.planId);
 const required=Array.isArray(application.requiredEntitlements)?application.requiredEntitlements:[];
 const requiredPrices=Array.isArray(application.requiredPriceIds)?application.requiredPriceIds:[];
 const entitlementGrant=required.length>0&&required.every(k=>keys.includes(k));
 const priceGrant=requiredPrices.some(id=>activePrices.includes(id));
 const legacyGrant=['active','trialing'].includes(user?.stripeSubscriptionStatus)&&requiredPrices.includes(user?.stripePriceId);
 const free=required.length===0&&requiredPrices.length===0;
 const allowed=adminGrant||entitlementGrant||priceGrant||legacyGrant||free;
 return {allowed,reason:allowed?'granted':'entitlement_required',grants:keys};
}
module.exports={evaluatePolicy};
