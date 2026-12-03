// Browser-side session. MEMORY ONLY: no cookies, no localStorage/sessionStorage/IndexedDB.
// A full page reload therefore signs the user out (by design); client-side navigation keeps the session.
export const basePath = process.env.NEXT_PUBLIC_ACCOUNT_BASE_PATH ?? "/account";

let handle = null;                 // opaque 256-bit session handle (not a JWT)
let idToken = null;                // Firebase ID token, only for api/greywolf/* calls
let idExpiresAt = 0;
let uid = null;
let onExpired = () => {};

export const hasSession = () => !!handle;
export const setSessionHandle = (h) => { handle = h; idToken = null; idExpiresAt = 0; };
export const clearSession = () => { handle = null; idToken = null; idExpiresAt = 0; uid = null; };
export const onSessionExpired = (fn) => { onExpired = fn; };

// Calls Account's own tiny session service.
export async function accountApi(path, { method = "GET", body } = {}) {
  const r = await fetch(`${basePath}/api${path}`, {
    method,
    credentials: "omit",
    headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...(handle ? { Authorization: `Bearer ${handle}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) {
    if (r.status === 401 && handle) { clearSession(); onExpired(); }
    throw Object.assign(new Error(d.message || "Request failed."), { status: r.status, code: d.error });
  }
  return d;
}

// Fresh Firebase ID token for subscription-site's backend. Held in memory only.
export async function getIdToken() {
  if (!handle) throw Object.assign(new Error("Not signed in."), { code: "auth/no-session" });
  if (!idToken || idExpiresAt - Date.now() < 60000) {
    const t = await accountApi("/session/token", { method: "POST" });
    idToken = t.idToken; idExpiresAt = t.idExpiresAt; uid = t.uid;
  }
  return { idToken, uid };
}
