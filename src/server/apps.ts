import { getAdminDb } from './admin';
const security = require('./security.cjs');
export type RegisteredApplication = { id:string; name:string; description?:string; domain:string; callbackUrls:string[]; logoutUrls?:string[]; enabled:boolean; requiredEntitlements?:string[]; clientSecretHash?:string };
export async function getApplication(id:string):Promise<RegisteredApplication|null> {
 const db=getAdminDb();
 const snap=await db.collection('applications').doc(id).get();
 return snap.exists ? ({id:snap.id,...snap.data()} as RegisteredApplication) : null;
}
export function validCallback(app:RegisteredApplication, callback:string) {
 return security.exactCallbackMatch(app.callbackUrls,callback);
}
export function verifyClientSecret(secret:string, hash:string) {
 return security.safeSecretMatch(secret,hash);
}
