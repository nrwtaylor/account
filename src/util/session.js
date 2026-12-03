// Browser-side session. MEMORY ONLY: no cookies, no localStorage/sessionStorage/IndexedDB.
// A full page reload therefore signs the user out (by design); client-side navigation keeps the session.
export const basePath = process.env.NEXT_PUBLIC_ACCOUNT_BASE_PATH ?? "/account";

let handle = null;                 // opaque 256-bit session handle (not a JWT)
let accessToken = null;            // short-lived greywolf user token (HS256 JWT) for api/greywolf/* calls; never a Firebase token
let expiresAt = 0;
let uid = null;
let onExpired = () => {};

export const hasSession = () => !!handle;
export const setSessionHandle = (h) => { handle = h; accessToken = null; expiresAt = 0; };
export const clearSession = () => { handle = null; accessToken = null; expiresAt = 0; uid = null; };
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

// Fresh greywolf user token for subscription-site's backend. Held in memory only.
export async function getAccessToken() {
  if (!handle) throw Object.assign(new Error("Not signed in."), { code: "auth/no-session" });
  if (!accessToken || expiresAt - Date.now() < 60000) {
    const t = await accountApi("/session/token", { method: "POST" });
    accessToken = t.accessToken; expiresAt = t.expiresAt; uid = t.uid;
  }
  return { accessToken, uid };
}
