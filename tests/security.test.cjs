const test=require('node:test');
const assert=require('node:assert/strict');
const {opaqueHandle,sha256,isOpaqueHandle,exactCallbackMatch,safeSecretMatch,isSessionActive}=require('../src/server/security.cjs');
const {evaluatePolicy}=require('../src/server/entitlementPolicy.cjs');
const {validateAuthorizationRecord}=require('../src/server/ssoPolicy.cjs');

test('session handles are high entropy opaque non-JWT values',()=>{
 const a=opaqueHandle(),b=opaqueHandle();
 assert.equal(a.length,43);
 assert.equal(isOpaqueHandle(a),true);
 assert.equal(a.includes('.'),false);
 assert.notEqual(a,b);
});
test('JWT-shaped and malformed values are rejected as session handles',()=>{
 for(const value of ['a.b.c','eyJhbGciOiJIUzI1NiJ9.abc.def','short','',null]) assert.equal(isOpaqueHandle(value),false);
});
test('authorization callbacks require exact registered URL equality',()=>{
 const registered=['https://app.example.com/auth/callback'];
 assert.equal(exactCallbackMatch(registered,'https://app.example.com/auth/callback'),true);
 assert.equal(exactCallbackMatch(registered,'https://app.example.com.evil.test/auth/callback'),false);
 assert.equal(exactCallbackMatch(registered,'https://app.example.com/other'),false);
});
test('server-to-server application secret uses constant-time digest comparison',()=>{
 const secret='test-secret-value';
 assert.equal(safeSecretMatch(secret,sha256(secret)),true);
 assert.equal(safeSecretMatch('wrong-secret',sha256(secret)),false);
});
test('opaque session handles are not JWTs and have no persistent browser storage references',()=>{
 const fs=require('node:fs'),path=require('node:path');
 const auth=fs.readFileSync(path.join(__dirname,'../src/util/auth.js'),'utf8');
 assert.match(auth,/memorySession/);
 assert.doesNotMatch(auth,/localStorage|sessionStorage|indexedDB/);
 assert.doesNotMatch(auth,/document\.cookie|Set-Cookie/i);
});
test('Greywolf adapter is explicitly unconfigured and does not fabricate an endpoint',()=>{
 const fs=require('node:fs'),path=require('node:path');
 const source=fs.readFileSync(path.join(__dirname,'../src/server/greywolf.ts'),'utf8');
 assert.match(source,/intentionally NOT guessed/);
 assert.match(source,/adapter is not configured/);
 assert.doesNotMatch(source,/fetch\(/);
});

test('session policy rejects expired, revoked and unknown sessions',()=>{
 const now=100000;
 assert.equal(isSessionActive({expiresAt:now+1000},now),true);
 assert.equal(isSessionActive({expiresAt:now-1},now),false);
 assert.equal(isSessionActive({expiresAt:now+1000,revokedAt:now-10},now),false);
 assert.equal(isSessionActive(null,now),false);
});
test('entitlements allow active Stripe subscription price mapping',()=>{
 const result=evaluatePolicy({application:{enabled:true,requiredPriceIds:['price_pro']},user:{},subscriptions:[{status:'active',planId:'price_pro'}]});
 assert.equal(result.allowed,true);
});
test('entitlements reject expired, cancelled and past-due subscriptions',()=>{
 for(const status of ['canceled','past_due','incomplete','unpaid']){
  const result=evaluatePolicy({application:{enabled:true,requiredPriceIds:['price_pro']},user:{},subscriptions:[{status,planId:'price_pro'}]});
  assert.equal(result.allowed,false,status);
 }
});
test('entitlements support free access and administrative grants',()=>{
 assert.equal(evaluatePolicy({application:{enabled:true},user:{}}).allowed,true);
 assert.equal(evaluatePolicy({application:{enabled:true,requiredEntitlements:['editor']},user:{},grants:[{status:'active',source:'admin',entitlement:'admin'}]}).allowed,true);
});
test('entitlements deny missing, expired and suspended grants and disabled apps',()=>{
 const now=100000;
 assert.equal(evaluatePolicy({application:{enabled:false},user:{}}).reason,'application_unavailable');
 assert.equal(evaluatePolicy({application:{enabled:true,requiredEntitlements:['editor']},user:{},grants:[]}).allowed,false);
 assert.equal(evaluatePolicy({application:{enabled:true,requiredEntitlements:['editor']},user:{},grants:[{status:'suspended',entitlement:'editor'}]}).allowed,false);
 assert.equal(evaluatePolicy({application:{enabled:true,requiredEntitlements:['editor']},user:{},grants:[{status:'active',entitlement:'editor',expiresAt:new Date(now-1)}],now}).allowed,false);
});
test('authorization codes are short-lived and bound to app and exact callback',()=>{
 const record={applicationId:'app-one',redirectUri:'https://app.example.com/callback',createdAt:1000};
 assert.equal(validateAuthorizationRecord(record,{applicationId:'app-one',redirectUri:record.redirectUri,now:2000}).valid,true);
 assert.equal(validateAuthorizationRecord(record,{applicationId:'app-one',redirectUri:record.redirectUri,now:92001}).reason,'code_expired');
 assert.equal(validateAuthorizationRecord(record,{applicationId:'app-two',redirectUri:record.redirectUri,now:2000}).reason,'application_mismatch');
 assert.equal(validateAuthorizationRecord(record,{applicationId:'app-one',redirectUri:'https://evil.example/callback',now:2000}).reason,'redirect_mismatch');
 assert.equal(validateAuthorizationRecord(null,{applicationId:'app-one',redirectUri:record.redirectUri}).valid,false);
});
test('Stripe webhook is signature verified and has idempotency receipts',()=>{
 const fs=require('node:fs'),path=require('node:path');
 const source=fs.readFileSync(path.join(__dirname,'../src/pages/api/stripe-webhook.js'),'utf8');
 assert.match(source,/stripe\.webhooks\.constructEvent/);
 assert.match(source,/bodyParser:\s*false/);
 assert.match(source,/stripeWebhookEvents/);
 assert.match(source,/runTransaction/);
});
test('browser API requests omit cookies and do not persist session handles',()=>{
 const fs=require('node:fs'),path=require('node:path');
 const auth=fs.readFileSync(path.join(__dirname,'../src/util/auth.js'),'utf8');
 const api=fs.readFileSync(path.join(__dirname,'../src/util/accountApi.js'),'utf8');
 assert.match(auth,/credentials:'omit'/);
 assert.match(api,/credentials:'omit'/);
 assert.doesNotMatch(auth,/localStorage|sessionStorage|indexedDB|document\.cookie/);
});
test('server secrets are not referenced by frontend application modules',()=>{
 const fs=require('node:fs'),path=require('node:path');
 const files=['src/util/auth.js','src/util/accountApi.js','src/pages/index.js','src/pages/settings/[section].js','src/pages/auth/[type].js'];
 for(const file of files){const src=fs.readFileSync(path.join(__dirname,'..',file),'utf8');assert.doesNotMatch(src,/GREYWOLF_SERVER_CREDENTIAL|STRIPE_SECRET_KEY|FIREBASE_PRIVATE_KEY/);}
});

test('authorization codes use atomic Redis GETDEL and a 90-second TTL',()=>{
 const fs=require('node:fs'),path=require('node:path');
 const source=fs.readFileSync(path.join(__dirname,'../src/server/authorizationCode.ts'),'utf8');
 assert.match(source,/\bGETDEL\b/);
 assert.match(source,/\bEX',90/);
});
test('application secrets are hashed and never returned by Account registration APIs',()=>{
 const fs=require('node:fs'),path=require('node:path');
 const source=fs.readFileSync(path.join(__dirname,'../src/pages/api/admin/applications.js'),'utf8');
 assert.match(source,/clientSecretHash/);
 assert.doesNotMatch(source,/clientSecret\s*[,}]/);
 assert.doesNotMatch(source,/randomBytes/);
});
test('browser handoff redirects contain only the one-time code and state, not platform JWTs',()=>{
 const fs=require('node:fs'),path=require('node:path');
 const source=fs.readFileSync(path.join(__dirname,'../src/pages/auth/[type].js'),'utf8');
 assert.match(source,/searchParams\.set\('code',h\.code\)/);
 assert.doesNotMatch(source,/searchParams\.set\(['"](?:token|jwt|access_token)['"]/i);
});
