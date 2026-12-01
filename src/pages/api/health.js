import {runtimeConfigStatus} from '../../server/config';
import {redisCommand} from '../../server/redis';
export default async function handler(req,res){
 if(req.method!=='GET')return res.status(405).end();
 const config=runtimeConfigStatus();
 let redis=false;
 if(config.ready){try{redis=(await redisCommand('PING'))==='PONG';}catch{}}
 const ready=config.ready&&redis;
 return res.status(ready?200:503).json({status:ready?'ready':'not_ready',dependencies:{firebaseConfiguration:config.missing.length===0,sharedSessionStore:redis,stripeConfiguration:!config.missing.includes('STRIPE_SECRET_KEY')&&!config.missing.includes('STRIPE_WEBHOOK_SECRET'),greywolfIssuerImplemented:config.greywolfIssuerImplemented,greywolfConfigurationProvided:config.greywolfConfigurationProvided},missingConfiguration:config.missing});
}
