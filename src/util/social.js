// Social sign-in, like subscription-site: Firebase SDK popup with a list of enabled providers.
// Differences: persistence is in-memory (nothing written to IndexedDB/localStorage), and the SDK user is
// signed out immediately after its tokens are handed to Account's session service (which keeps them in Redis).
const NAMES = { google: "Google", facebook: "Facebook", twitter: "Twitter", github: "GitHub" };

// Enabled buttons, e.g. NEXT_PUBLIC_AUTH_PROVIDERS=google,facebook,twitter,github (also enable each in Firebase console)
export const enabledProviders = (process.env.NEXT_PUBLIC_AUTH_PROVIDERS || "")
  .split(",").map((s) => s.trim().toLowerCase()).filter((s) => NAMES[s]);
export const providerLabel = (id) => NAMES[id];

export async function popupSignIn(name) {
  const [{ initializeApp, getApps, getApp }, A] = await Promise.all([import("firebase/app"), import("firebase/auth")]);
  const app = getApps().length ? getApp() : initializeApp({
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  });
  let auth;
  try { auth = A.initializeAuth(app, { persistence: A.inMemoryPersistence, popupRedirectResolver: A.browserPopupRedirectResolver }); }
  catch { auth = A.getAuth(app); }                       // already initialised (client-side navigation)

  const provider = {
    google: () => new A.GoogleAuthProvider(),
    facebook: () => { const p = new A.FacebookAuthProvider(); p.setCustomParameters({ display: "popup" }); return p; },
    twitter: () => new A.TwitterAuthProvider(),
    github: () => new A.GithubAuthProvider(),
  }[name]?.();
  if (!provider) throw new Error("Unsupported sign-in provider.");

  try {
    const { user } = await A.signInWithPopup(auth, provider);
    return { idToken: await user.getIdToken(), refreshToken: user.refreshToken };
  } catch (e) {
    if (e.code === "auth/popup-closed-by-user" || e.code === "auth/cancelled-popup-request") throw new Error("Sign-in was cancelled.");
    if (e.code === "auth/account-exists-with-different-credential") throw new Error("An account already exists with this email using a different sign-in method. Sign in with that method.");
    throw new Error(e.message || "Sign-in failed.");
  } finally {
    await A.signOut(auth).catch(() => {});
  }
}
