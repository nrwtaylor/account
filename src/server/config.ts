const REQUIRED_RUNTIME_VARS=[
 'NEXT_PUBLIC_FIREBASE_API_KEY','FIREBASE_PROJECT_ID','FIREBASE_CLIENT_EMAIL',
 'FIREBASE_PRIVATE_KEY','SESSION_STORE_URL','SESSION_STORE_TOKEN','ACCOUNT_PUBLIC_URL',
 'STRIPE_SECRET_KEY','STRIPE_WEBHOOK_SECRET'
];
export function runtimeConfigStatus(){
 const missing=REQUIRED_RUNTIME_VARS.filter(name=>!process.env[name]);
 return {ready:missing.length===0,missing,greywolfConfigurationProvided:!!process.env.GREYWOLF_BASE_URL&&!!process.env.GREYWOLF_SERVER_CREDENTIAL,greywolfIssuerImplemented:false};
}
