import { required, accountUrl, basePath } from './env';
const endpoint = (method: string) => `https://identitytoolkit.googleapis.com/v1/accounts:${method}?key=${required('NEXT_PUBLIC_FIREBASE_API_KEY')}`;
async function call(method: string, payload: any) {
  const response = await fetch(endpoint(method), { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload), signal:AbortSignal.timeout(10000) });
  const data = await response.json();
  if (!response.ok) {
    const code = data?.error?.message || 'AUTHENTICATION_FAILED';
    const map: Record<string,string> = { EMAIL_EXISTS:'This email is already registered.', INVALID_LOGIN_CREDENTIALS:'Email or password is incorrect.', EMAIL_NOT_FOUND:'Email or password is incorrect.', INVALID_PASSWORD:'Email or password is incorrect.', USER_DISABLED:'This account has been disabled.', TOO_MANY_ATTEMPTS_TRY_LATER:'Too many attempts. Try again later.', WEAK_PASSWORD:'Choose a stronger password.' };
    throw Object.assign(new Error(map[code] || 'Authentication request failed.'), { code });
  }
  return data;
}

export async function signInWithProviderAccessToken(providerId: string, accessToken: string) {
  // The original subscription-site actively enabled Google on its login page.
  // Keep this allowlist explicit; add providers only when their Firebase provider
  // is enabled and their token exchange has been implemented and tested.
  if (providerId !== 'google.com') {
    throw Object.assign(new Error('This sign-in provider is not enabled.'), { code: 'PROVIDER_NOT_ENABLED' });
  }
  if (typeof accessToken !== 'string' || accessToken.length < 20 || accessToken.length > 8192) {
    throw Object.assign(new Error('Invalid provider credential.'), { code: 'INVALID_PROVIDER_CREDENTIAL' });
  }
  const requestUri = `${accountUrl()}${basePath}/auth/signin`;
  return call('signInWithIdp', {
    postBody: `access_token=${encodeURIComponent(accessToken)}&providerId=${encodeURIComponent(providerId)}`,
    requestUri,
    returnIdpCredential: true,
    returnSecureToken: true
  });
}

export const signUp = (email:string,password:string) => call('signUp',{email,password,returnSecureToken:true});
export const signIn = (email:string,password:string) => call('signInWithPassword',{email,password,returnSecureToken:true});
export const resetPassword = (email:string) => call('sendOobCode',{requestType:'PASSWORD_RESET',email});
export const sendVerification = (idToken:string) => call('sendOobCode',{requestType:'VERIFY_EMAIL',idToken});
export const changePassword = (idToken:string,password:string) => call('update',{idToken,password,returnSecureToken:true});
export const changeEmail = (idToken:string,email:string) => call('update',{idToken,email,returnSecureToken:true});
export const lookupAccount = (idToken:string) => call('lookup',{idToken});
export async function verifyFirebaseToken(idToken:string) {
  const admin = (await import('firebase-admin')).default;
  if (!admin.apps.length) admin.initializeApp({ credential: admin.credential.cert({
    projectId: required('FIREBASE_PROJECT_ID'), clientEmail: required('FIREBASE_CLIENT_EMAIL'),
    privateKey: required('FIREBASE_PRIVATE_KEY').replace(/\\n/g,'\n')
  })});
  return admin.auth().verifyIdToken(idToken, true);
}

export async function refreshFirebaseSession(refreshToken:string) {
 const key=required('NEXT_PUBLIC_FIREBASE_API_KEY');
 const response=await fetch(`https://securetoken.googleapis.com/v1/token?key=${key}`,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'refresh_token',refresh_token:refreshToken}),signal:AbortSignal.timeout(10000)});
 const data=await response.json();
 if(!response.ok) throw new Error('Firebase session refresh failed');
 return {idToken:data.id_token as string,refreshToken:data.refresh_token as string,expiresIn:Number(data.expires_in||3600)};
}

export const applyEmailActionCode = (oobCode:string) => call('update',{oobCode});
export const completePasswordReset = (oobCode:string,newPassword:string) => call('resetPassword',{oobCode,newPassword});
