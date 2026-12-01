const {randomBytes,createHash,timingSafeEqual}=require('crypto');
function opaqueHandle(){return randomBytes(32).toString('base64url');}
function sha256(value){return createHash('sha256').update(value).digest('hex');}
function isOpaqueHandle(value){return typeof value==='string' && /^[A-Za-z0-9_-]{40,100}$/.test(value) && !value.includes('.');}
function exactCallbackMatch(registered,requested){return Array.isArray(registered)&&registered.includes(requested);}
function isSessionActive(session,now=Date.now()){return !!session&&Number.isFinite(session.expiresAt)&&session.expiresAt>now&&!session.revokedAt;}
function safeSecretMatch(secret,expectedHex){
 try{const a=createHash('sha256').update(secret).digest(),b=Buffer.from(expectedHex,'hex');return a.length===b.length&&timingSafeEqual(a,b);}catch{return false;}
}
module.exports={opaqueHandle,sha256,isOpaqueHandle,exactCallbackMatch,safeSecretMatch,isSessionActive};
