import requireAuth from './_require-auth';
import {getAdminDb} from '../../server/admin';
const stripe=require('stripe')(process.env.STRIPE_SECRET_KEY);
export default requireAuth(async(req,res)=>{
 if(req.method!=='POST')return res.status(405).json({error:'method_not_allowed'});
 const adminDoc=await getAdminDb().collection('admins').doc(req.user.uid).get();
 if(!adminDoc.exists)return res.status(403).json({error:'admin_required'});
 const {subscriptionId,metadata}=req.body||{};
 if(!subscriptionId||!metadata||typeof metadata!=='object'||Array.isArray(metadata))return res.status(400).json({error:'invalid_input'});
 const safeMetadata={};
 for(const [key,value] of Object.entries(metadata)){if(!/^[a-zA-Z0-9_]{1,40}$/.test(key)||typeof value!=='string'||value.length>500)return res.status(400).json({error:'invalid_metadata'});safeMetadata[key]=value;}
 try{const subscription=await stripe.subscriptions.update(subscriptionId,{metadata:safeMetadata});return res.status(200).json({success:true,subscriptionId:subscription.id});}
 catch(error){console.error('subscription metadata update failed',{code:error.code||'stripe_error'});return res.status(502).json({error:'subscription_update_failed'});}
});
