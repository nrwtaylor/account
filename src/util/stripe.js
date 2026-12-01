import {accountApi} from './accountApi';
import {getStripePriceId} from './prices';
export async function redirectToCheckout(planOrPriceId) {
 const priceId=getStripePriceId(planOrPriceId)||planOrPriceId;
 if(!priceId) throw new Error('This plan is not configured.');
 const session=await accountApi('/api/billing/checkout',{priceId},'POST');
 if(!session.url) throw new Error('Stripe checkout is unavailable.');
 window.location.assign(session.url);
}
export async function redirectToBilling() {
 const session=await accountApi('/api/billing/portal',{},'POST');
 if(!session.url) throw new Error('Stripe billing portal is unavailable.');
 window.location.assign(session.url);
}
