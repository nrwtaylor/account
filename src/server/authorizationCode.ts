const security = require('./security.cjs');
import { redisCommand } from './redis';
const hash=security.sha256;
export async function issueAuthorizationCode(input:{uid:string;applicationId:string;redirectUri:string;email:string}) {
 const code=security.opaqueHandle();
 await redisCommand('SET',`account:code:${hash(code)}`,JSON.stringify({...input,createdAt:Date.now()}),'EX',90,'NX');
 return code;
}
export async function consumeAuthorizationCode(code:string) {
 if(!security.isOpaqueHandle(code)) return null;
 const raw=await redisCommand<string|null>('GETDEL',`account:code:${hash(code)}`);
 return raw ? JSON.parse(raw) : null;
}
