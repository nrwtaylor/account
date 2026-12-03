import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/router";
import { popupSignIn } from "./social";
import { accountApi, setSessionHandle, clearSession, onSessionExpired } from "./session";

const ctx = createContext(null);
export const useAuth = () => useContext(ctx);

// `user` is undefined until the first render settles; null when signed out; the profile object when signed in.
export function AuthProvider({ children }) {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    onSessionExpired(() => { setUser(null); setNotice("Your session expired. Please sign in again."); });
  }, []);

  const start = useCallback(async (path, body) => {
    const d = await accountApi(path, { method: "POST", body });
    setSessionHandle(d.handle); setUser(d.profile); setNotice(null);
    return d.profile;
  }, []);

  const value = useMemo(() => ({
    user, notice, clearNotice: () => setNotice(null),
    signin: (email, password) => start("/session/login", { email, password }),
    signinWithProvider: async (name) => start("/session/social", await popupSignIn(name)),
    signup: (email, password, name) => start("/session/register", { email, password, name }),
    signout: async () => { try { await accountApi("/session", { method: "DELETE" }); } catch {} clearSession(); setUser(null); router.push("/auth/signin"); },
    refresh: async () => { const d = await accountApi("/session"); setUser(d.profile); return d.profile; },
    updateProfile: async (body) => { const d = await accountApi("/session/profile", { method: "PATCH", body }); setUser(d.profile); return d.message; },
    resendVerification: () => accountApi("/session/verify-email", { method: "POST" }),
    sendReset: (email) => accountApi("/auth/reset", { method: "POST", body: { email } }),
  }), [user, notice, start, router]);

  return <ctx.Provider value={value}>{children}</ctx.Provider>;
}

// Redirect to sign-in when there is no in-memory session (e.g. after a reload).
export function useRequireAuth() {
  const auth = useAuth(); const router = useRouter();
  useEffect(() => { if (!auth.user) router.replace("/auth/signin"); }, [auth.user, router]);
  return auth;
}
