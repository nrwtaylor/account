// Hidden same-origin page that other apps embed in an iframe (via the account-client package).
// It holds the Firebase SDK session and answers postMessage requests from its embedding parent ONLY.
// It never puts a token in a URL and never talks to any other window or origin.
import { useEffect } from "react";
import { getFirebase } from "util/firebase";
import { toBridgeUser } from "util/auth";
import { authMessage, createBridgeHandler } from "account-client/bridge";   // the protocol lives in the account-client repo

export default function Bridge() {
  useEffect(() => {
    if (window.parent === window) return;                 // not framed: do nothing
    const origin = window.location.origin;
    const post = (m) => window.parent.postMessage(m, origin);
    let unsub, listener, alive = true, current;

    getFirebase().then(({ A, auth }) => {
      if (!alive) return;
      listener = createBridgeHandler({
        origin, parent: window.parent, post, getUser: () => current,
        getToken: async (force) => { const u = auth.currentUser; if (!u) return null; const r = await u.getIdTokenResult(force); return { token: r.token, expiresAt: Date.parse(r.expirationTime) }; },
        signOut: () => A.signOut(auth),
      });
      window.addEventListener("message", listener);
      unsub = A.onAuthStateChanged(auth, (u) => { current = toBridgeUser(u); post(authMessage(current)); });
/*
unsub = A.onAuthStateChanged(auth, (u) => {
  current = toBridgeUser(u);
  console.log("[bridge]", Math.round(performance.now()),
    "firebase:", u ? u.uid : null, "bridge:", current === undefined ? "undefined" : current ? "user" : "null");
  post(authMessage(current));
});
*/

    });
    return () => { alive = false; unsub?.(); if (listener) window.removeEventListener("message", listener); };
  }, []);
  return null;
}
Bridge.bare = true;
