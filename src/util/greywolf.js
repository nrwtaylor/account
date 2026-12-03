// The SAME backend calls subscription-site makes: `${NEXT_PUBLIC_STACK_AUTH_DOMAIN}/api/greywolf/<endpoint>`
// with `Authorization: Bearer <Firebase ID token>` and `user: <uid>` merged into the body.
// Account implements none of this logic itself (no Stripe or Browndog code here).
import { loadStripe } from "@stripe/stripe-js";
import { getIdToken, forceSignOut } from "./firebase";

const basePath = process.env.NEXT_PUBLIC_ACCOUNT_BASE_PATH ?? "/account";

const apiPrefix = process.env.NEXT_PUBLIC_STACK_AUTH_DOMAIN;

export class CustomError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}

// Mirrors subscription-site src/util/util.js apiRequest (response envelope { status, data }).
export async function apiRequest(path, method = "GET", data) {
  const { idToken, uid } = await getIdToken();
  const options = { method, headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` } };
  if (method !== "GET" && method !== "HEAD") options.body = JSON.stringify({ ...data, user: uid });
  const response = await fetch(`${apiPrefix}/${path}`, options).then((r) => r.json());
  if (response.status === "error") {
    if (response.code === "auth/invalid-user-token") await forceSignOut();
    throw new CustomError(response.code, response.message);
  }
  return response.data;
}

/* ---- subscription-site endpoints used by Account ---- */
export const getStripeProducts = () => apiRequest("api/greywolf/getStripeProducts", "GET");
export const getSubscriptions = (customerId) => apiRequest("api/greywolf/getSubscriptions", "POST", { customerId });
export const cancelSubscription = (subscriptionId) => apiRequest("api/greywolf/cancelSubscription", "POST", { subscriptionId });
export const getSubscriberApiKey = (subscriber) => apiRequest("api/greywolf/getSubscriberApiKey", "POST", { subscriber });
export const resetSubscriberApiKey = (subscriber) => apiRequest("api/greywolf/resetSubscriberApiKey", "POST", { subscriber });

let stripePromise;
const stripe = () => (stripePromise ||= loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY, { apiVersion: "2020-08-27" }));

export async function redirectToCheckout(priceId) {
  const back = `${window.location.origin}${basePath}/settings/subscriptions`;
  const session = await apiRequest("api/greywolf/stripe-create-checkout-session", "POST", { priceId, successUrl: back, cancelUrl: back });
  return (await stripe()).redirectToCheckout({ sessionId: session.id });
}

export async function redirectToBilling() {
  const session = await apiRequest("api/greywolf/stripe-create-billing-session", "POST", {
    returnUrl: `${window.location.origin}${basePath}/settings/billing`,
  });
  window.location.href = session.url;
}
