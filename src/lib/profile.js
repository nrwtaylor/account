const fb = require("./firebase");
// Identity (Firebase) merged with the same users/{uid} fields subscription-site's `auth.user` carries.
async function loadProfile(session) {
  const [u, doc] = await Promise.all([fb.lookup(session.idToken), fb.getUserDoc(session.idToken, session.uid)]);
  return {
    uid: u.uid, email: u.email, providers: u.providers, hasPassword: u.providers.includes("password"), emailVerified: u.emailVerified, createdAt: u.createdAt,
    name: doc.name || u.displayName || "",
    stripeCustomerId: doc.stripeCustomerId || null,
    stripeSubscriptionId: doc.stripeSubscriptionId || null,
    stripePriceId: doc.stripePriceId || null,
    stripeSubscriptionStatus: doc.stripeSubscriptionStatus || null,
  };
}
module.exports = { loadProfile };
