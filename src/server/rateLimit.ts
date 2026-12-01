import {createHash} from 'crypto';
import {redisCommand} from './redis';
export async function enforceRateLimit(req:any,scope:string,limit=8,windowSeconds=60) {
 const ip=String(req.headers['x-forwarded-for']||req.socket?.remoteAddress||'unknown').split(',')[0].trim();
 const key=createHash('sha256').update(`${scope}:${ip}`).digest('hex');
 const count=await redisCommand<number>('INCR',`account:rate:${key}`);
 if(count===1) await redisCommand('EXPIRE',`account:rate:${key}`,windowSeconds);
 return count<=limit;
}
