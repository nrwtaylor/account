// Stripe Price IDs are identifiers, not secrets. Configure them explicitly for the browser UI
// and independently validate them against server-side STRIPE_PRICE_* values.
const stripePriceIds = {
  starter: process.env.NEXT_PUBLIC_STRIPE_PRICE_STARTER,
  pro: process.env.NEXT_PUBLIC_STRIPE_PRICE_PRO,
  business: process.env.NEXT_PUBLIC_STRIPE_PRICE_BUSINESS,
};
export function getStripePriceId(planId) { return stripePriceIds[planId]; }
export function getFriendlyPlanId(stripePriceId) {
  return Object.keys(stripePriceIds).find(key => stripePriceIds[key] === stripePriceId);
}
