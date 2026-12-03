// The Firebase SDK lives in Account only. getAuth() with NO persistence option = the SDK default (IndexedDB, then
// localStorage), exactly as subscription-site. Same origin + same apiKey + default app => the same stored login.
let cached;
export function getFirebase() {
  if (typeof window === "undefined") return Promise.reject(new Error("Firebase is browser-only"));
  return (cached ||= (async () => {
    const [{ initializeApp, getApps, getApp }, A, F] = await Promise.all([import("firebase/app"), import("firebase/auth"), import("firebase/firestore")]);
    const app = getApps().length ? getApp() : initializeApp({
      apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
      authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
      projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    });
    return { A, F, auth: A.getAuth(app), db: F.getFirestore(app) };
  })());
}

// Same contract as subscription-site's apiRequest: the SDK returns a cached token or silently refreshes it.
export async function getIdToken() {
  const { auth } = await getFirebase();
  const u = auth.currentUser;
  if (!u) throw Object.assign(new Error("Not signed in."), { code: "auth/no-user" });
  return { idToken: await u.getIdToken(), uid: u.uid };
}
export async function forceSignOut() { const { A, auth } = await getFirebase(); await A.signOut(auth).catch(() => {}); }
