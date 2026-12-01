import requireAuth from './_require-auth';
import {getAdminDb} from '../../server/admin';
import axios from 'axios';
const {randomUUID}=require('crypto');
export default requireAuth(async(req,res)=>{
 if(req.method!=='POST')return res.status(405).json({error:'method_not_allowed'});
 const adminDoc=await getAdminDb().collection('admins').doc(req.user.uid).get();
 if(!adminDoc.exists)return res.status(403).json({error:'admin_required'});
 const {customerEmails,subject,templateId,signal}=req.body||{};
 if(!Array.isArray(customerEmails)||customerEmails.length<1||customerEmails.length>100||customerEmails.some(email=>typeof email!=='string'||email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)))return res.status(400).json({error:'invalid_recipients'});
 if(typeof subject!=='string'||subject.length>200||typeof templateId!=='number')return res.status(400).json({error:'invalid_message'});
 try{
  const results=await Promise.all(customerEmails.map(email=>axios.post('https://api.brevo.com/v3/smtp/email',{sender:{name:'Account',email:process.env.EMAIL_FROM_ADDRESS||'no-reply@example.com'},to:[{email}],subject,templateId,params:{signal}},{headers:{'Content-Type':'application/json','api-key':process.env.BREVO_API_KEY,'Idempotency-Key':randomUUID()},timeout:10000})));
  return res.status(200).json({success:true,sent:results.length});
 }catch(error){console.error('bulk email delivery failed',{status:error.response?.status||'unknown'});return res.status(502).json({error:'email_delivery_failed'});}
});
