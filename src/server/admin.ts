import admin from 'firebase-admin';
import { required } from './env';
export function getAdminApp() {
 if(!admin.apps.length) admin.initializeApp({credential:admin.credential.cert({
  projectId:required('FIREBASE_PROJECT_ID'),
  clientEmail:required('FIREBASE_CLIENT_EMAIL'),
  privateKey:required('FIREBASE_PRIVATE_KEY').replace(/\\n/g,'\n')
 })});
 return admin;
}
export function getAdminDb(){return getAdminApp().firestore();}
