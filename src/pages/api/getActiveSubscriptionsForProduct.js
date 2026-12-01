import requireAuth from './_require-auth';
import {getAdminDb} from '../../server/admin';
const stripe=require('stripe')(process.env.STRIPE_SECRET_KEY);
export default requireAuth(async(req,res)=>{
 if(req.method!=='GET')return res.status(405).json({error:'method_not_allowed'});
 const adminDoc=await getAdminDb().collection('admins').doc(req.user.uid).get();
 if(!adminDoc.exists)return res.status(403).json({error:'admin_required'});
 try{
  const {itemId}=req.query;if(typeof itemId!=='string'||!itemId)return res.status(400).json({error:'item_id_required'});
  const products=await stripe.products.list({limit:100,active:true});
  const filtered=products.data.filter(p=>p.metadata.itemId===itemId);
  if(!filtered.length)return res.status(404).json({error:'products_not_found'});
  const customerIds=new Set();
  for(const product of filtered){
   const prices=await stripe.prices.list({product:product.id,active:true,limit:100});
   for(const price of prices.data){
    const subs=await stripe.subscriptions.list({price:price.id,status:'active',limit:100});
    subs.data.forEach(sub=>customerIds.add(sub.customer));
   }
  }
  return res.status(200).json(Array.from(customerIds));
 }catch(error){console.error('active subscription lookup failed',{code:error.code||'stripe_error'});return res.status(502).json({error:'subscription_lookup_failed'});}
});
