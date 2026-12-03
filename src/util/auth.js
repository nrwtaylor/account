import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/router";
import { getFirebase } from "./firebase";

const MESSAGES = {
  "auth/invalid-credential": "Invalid email or password.", "auth/user-not-found": "Invalid email or password.", "auth/wrong-password": "Invalid email or password.",
  "auth/invalid-email": "Enter a valid email address.", "auth/email-already-in-use": "An account with this email already exists.",
  "auth/weak-password": "Password is too weak (minimum 6 characters).", "auth/too-many-requests": "Too many attempts. Try again later.",
  "auth/user-disabled": "This account has been disabled.", "auth/requires-recent-login": "Please sign in again to do this.",
  "auth/popup-closed-by-user": "Sign-in was cancelled.", "auth/cancelled-popup-request": "Sign-in was cancelled.",
  "auth/popup-blocked": "Your browser blocked the sign-in popup.",
  "auth/account-exists-with-different-credential": "An account already exists with this email using a different sign-in method. Sign in with that method.",
  "auth/invalid-api-key": "Account is not configured (Firebase API key).", "auth/unauthorized-domain": "This domain is not authorised for sign-in in Firebase.",
  "auth/operation-not-allowed": "This sign-in method is not enabled.", "auth/expired-action-code": "This link has expired.",
  "auth/invalid-action-code": "This link is invalid or has already been used.", "auth/network-request-failed": "Network error. Check your connection.",
};
export const friendly = (e) => MESSAGES[e?.code] || (e?.code ? "Something went wrong." : e?.message) || "Something went wrong.";
const fail = (e) => { throw Object.assign(new Error(friendly(e)), { code: e?.code }); };

export function toBridgeUser(u) {                   // what apps embedding /bridge may see (no tokens)
  return u && { uid: u.uid, email: u.email, emailVerified: u.emailVerified, name: u.displayName || "", providers: u.providerData.map((p) => p.providerId) };
}

async function buildUser(fb, F, db) {
  let doc = {};
  try { const s = await F.getDoc(F.doc(db, "users", fb.uid)); doc = s.exists() ? s.data() : {}; } catch {}   // same users/{uid} doc as subscription-site
  const providers = fb.providerData.map((p) => p.providerId);
  return { uid: fb.uid, email: fb.email, emailVerified: fb.emailVerified, name: doc.name || fb.displayName || "", providers, hasPassword: providers.includes("password"),
    createdAt: fb.metadata?.creationTime || null, stripeCustomerId: doc.stripeCustomerId || null, stripeSubscriptionStatus: doc.stripeSubscriptionStatus || null };
}

const ctx = createContext(null);
export const useAuth = () => useContext(ctx);

// status: "loading" | "in" | "out". `user` is the profile object when "in".
export function AuthProvider({ children }) {
  const router = useRouter();
  const [state, setState] = useState({ status: "loading", user: null });
  const seq = useRef(0);

  useEffect(() => {
    let unsub; let alive = true;
    getFirebase().then(({ A, F, auth, db }) => {
      unsub = A.onAuthStateChanged(auth, async (fb) => {
        const n = ++seq.current;
        if (!fb) return alive && setState({ status: "out", user: null });
        const user = await buildUser(fb, F, db);
        if (alive && n === seq.current) setState({ status: "in", user });
      });
    }).catch(() => alive && setState({ status: "out", user: null }));
    return () => { alive = false; unsub?.(); };
  }, []);

  const api = useMemo(() => {
    const reload = async () => { const { auth, F, db } = await getFirebase(); await auth.currentUser.reload(); setState({ status: "in", user: await buildUser(auth.currentUser, F, db) }); };
    const reauth = async (password) => {
      const { A, auth } = await getFirebase(); const u = auth.currentUser;
      await A.reauthenticateWithCredential(u, A.EmailAuthProvider.credential(u.email, password));
      return u;
    };
    const ensureDoc = async (F, db, u, extra = {}) => { try { await F.setDoc(F.doc(db, "users", u.uid), { email: u.email, ...extra }, { merge: true }); } catch {} };
    return {
      signin: async (email, password) => { try { const { A, auth } = await getFirebase(); await A.signInWithEmailAndPassword(auth, email, password); } catch (e) { fail(e); } },
      signup: async (email, password, name) => {
        try {
          const { A, F, auth, db } = await getFirebase();
          const { user } = await A.createUserWithEmailAndPassword(auth, email, password);
          if (name) await A.updateProfile(user, { displayName: name });
          await ensureDoc(F, db, user, name ? { name } : {});
          await A.sendEmailVerification(user).catch(() => {});
        } catch (e) { fail(e); }
      },
      signinWithProvider: async (name) => {
        try {
          const { A, F, auth, db } = await getFirebase();
          const provider = { google: () => new A.GoogleAuthProvider(), twitter: () => new A.TwitterAuthProvider(), github: () => new A.GithubAuthProvider(),
            facebook: () => { const p = new A.FacebookAuthProvider(); p.setCustomParameters({ display: "popup" }); return p; } }[name]?.();
          if (!provider) throw new Error("Unsupported sign-in provider.");
          const r = await A.signInWithPopup(auth, provider);
          if (A.getAdditionalUserInfo(r)?.isNewUser) await ensureDoc(F, db, r.user, r.user.displayName ? { name: r.user.displayName } : {});
        } catch (e) { fail(e); }
      },
      signout: async () => { const { A, auth } = await getFirebase(); await A.signOut(auth); router.push("/auth/signin"); },
      sendReset: async (email) => { try { const { A, auth } = await getFirebase(); await A.sendPasswordResetEmail(auth, email); } catch (e) { if (e?.code !== "auth/user-not-found") fail(e); } },
      resendVerification: async () => { try { const { A, auth } = await getFirebase(); await A.sendEmailVerification(auth.currentUser); } catch (e) { fail(e); } },
      refresh: reload,
      updateName: async (name) => {
        try { const { A, F, auth, db } = await getFirebase(); const n = name.trim().slice(0, 100);
          await F.setDoc(F.doc(db, "users", auth.currentUser.uid), { name: n }, { merge: true }); await A.updateProfile(auth.currentUser, { displayName: n }); await reload(); return "Saved."; } catch (e) { fail(e); }
      },
      changePassword: async (current, next) => { try { const { A } = await getFirebase(); const u = await reauth(current); await A.updatePassword(u, next); return "Password updated."; } catch (e) { fail(e); } },
      changeEmail: async (current, newEmail) => { try { const { A } = await getFirebase(); const u = await reauth(current); await A.verifyBeforeUpdateEmail(u, newEmail); return "Check the new address for a link to confirm the change."; } catch (e) { fail(e); } },
    };
  }, [router]);

  return <ctx.Provider value={{ ...state, ...api }}>{children}</ctx.Provider>;
}

// Redirect to sign-in when signed out. Pages render a loading state until `user` exists.
export function useRequireAuth() {
  const auth = useAuth(); const router = useRouter();
  useEffect(() => { if (auth.status === "out") router.replace("/auth/signin"); }, [auth.status, router]);
  return auth;
}
