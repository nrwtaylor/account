import { getAdminDb } from './admin';
const {evaluatePolicy}=require('./entitlementPolicy.cjs');
export type AccessDecision = { allowed:boolean; reason:string; grants:string[] };
export async function evaluateEntitlement(uid:string, applicationId:string):Promise<AccessDecision> {
 const db=getAdminDb();
 const app=await db.collection('applications').doc(applicationId).get();
 if(!app.exists||app.data()?.enabled!==true)return {allowed:false,reason:'application_unavailable',grants:[]};
 const [user,grantsSnap,subscriptions]=await Promise.all([
  db.collection('users').doc(uid).get(),
  db.collection('entitlements').where('userId','==',uid).where('applicationId','==',applicationId).get(),
  db.collection('subscriptions').where('userId','==',uid).get()
 ]);
 return evaluatePolicy({application:app.data(),user:user.data()||{},grants:grantsSnap.docs.map(d=>d.data()),subscriptions:subscriptions.docs.map(d=>d.data())});
}
