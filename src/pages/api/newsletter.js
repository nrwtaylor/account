const mailchimp=require('@mailchimp/mailchimp_marketing');
import {enforceRateLimit} from '../../server/rateLimit';
mailchimp.setConfig({apiKey:process.env.MAILCHIMP_API_KEY,server:process.env.MAILCHIMP_SERVER_PREFIX});
export default async function newsletter(req,res){
 if(req.method!=='POST')return res.status(405).json({error:'method_not_allowed'});
 try{
  if(!await enforceRateLimit(req,'newsletter',4,3600))return res.status(429).json({error:'rate_limited'});
  const email=req.body?.email;
  if(typeof email!=='string'||email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return res.status(400).json({error:'invalid_email'});
  await mailchimp.lists.addListMember(process.env.MAILCHIMP_AUDIENCE_ID,{email_address:email.trim().toLowerCase(),status:'pending'});
  return res.status(200).json({status:'success'});
 }catch(error){if(error.response?.body?.title==='Member Exists')return res.status(200).json({status:'success'});console.error('newsletter signup failed',{status:error.response?.status||'unknown'});return res.status(502).json({status:'error'});}
}
