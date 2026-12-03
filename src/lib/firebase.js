// Firebase via public REST APIs only (Identity Toolkit, Secure Token, Firestore). No Admin SDK / service account.
// Firestore access uses the user's own ID token, so the existing firestore.rules still apply.
// Base URLs are overridable so the Firebase Auth/Firestore emulators (or the test fake) can be used.
const IDT_BASE = () => process.env.FIREBASE_IDENTITY_BASE || "https://identitytoolkit.googleapis.com";
const TOKEN_BASE = () => process.env.FIREBASE_SECURETOKEN_BASE || "https://securetoken.googleapis.com";
const FS_BASE = () => process.env.FIREBASE_FIRESTORE_BASE || "https://firestore.googleapis.com";
const KEY = () => { const k = process.env.FIREBASE_API_KEY; if (!k) throw Object.assign(new Error("FIREBASE_API_KEY not configured"), { status: 503 }); return k; };
const PROJECT = () => { const p = process.env.FIREBASE_PROJECT_ID; if (!p) throw Object.assign(new Error("FIREBASE_PROJECT_ID not configured"), { status: 503 }); return p; };

const FRIENDLY = {
  EMAIL_NOT_FOUND: "Invalid email or password.",
  INVALID_PASSWORD: "Invalid email or password.",
  INVALID_LOGIN_CREDENTIALS: "Invalid email or password.",
  USER_DISABLED: "This account has been disabled.",
  EMAIL_EXISTS: "An account with this email already exists.",
  WEAK_PASSWORD: "Password is too weak (minimum 6 characters).",
  INVALID_OOB_CODE: "This link is invalid or has already been used.",
  EXPIRED_OOB_CODE: "This link has expired.",
  TOO_MANY_ATTEMPTS_TRY_LATER: "Too many attempts. Try again later.",
  CREDENTIAL_TOO_OLD_LOGIN_AGAIN: "Please sign in again.",
  TOKEN_EXPIRED: "Session expired.",
  INVALID_REFRESH_TOKEN: "Session expired.",
};

async function call(url, init) {
  const r = await fetch(url, { ...init, signal: AbortSignal.timeout(10000) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) {
    const code = String(d?.error?.message || "UNKNOWN").split(" ")[0];
    const status = r.status === 400 || r.status === 401 || r.status === 403 || r.status === 404 ? 400 : 503;
    throw Object.assign(new Error(FRIENDLY[code] || "Request failed."), { status, code, fatal: code === "TOKEN_EXPIRED" || code === "INVALID_REFRESH_TOKEN" || code === "USER_DISABLED" });
  }
  return d;
}
const idt = (method, body) => call(`${IDT_BASE()}/v1/accounts:${method}?key=${KEY()}`, {
  method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

const tokens = (d) => ({ uid: d.localId, email: d.email, idToken: d.idToken, refreshToken: d.refreshToken,
  idExpiresAt: Date.now() + Number(d.expiresIn || 3600) * 1000 });

const signIn = async (email, password) => tokens(await idt("signInWithPassword", { email, password, returnSecureToken: true }));
const signUp = async (email, password) => tokens(await idt("signUp", { email, password, returnSecureToken: true }));
const sendVerifyEmail = (idToken) => idt("sendOobCode", { requestType: "VERIFY_EMAIL", idToken });
const sendVerifyAndChangeEmail = (idToken, newEmail) => idt("sendOobCode", { requestType: "VERIFY_AND_CHANGE_EMAIL", idToken, newEmail });
const sendPasswordReset = (email) => idt("sendOobCode", { requestType: "PASSWORD_RESET", email });
const resetPassword = (oobCode, newPassword) => idt("resetPassword", { oobCode, newPassword });
const applyOobCode = (oobCode) => idt("update", { oobCode });           // verifyEmail / verifyAndChangeEmail
const setDisplayName = (idToken, displayName) => idt("update", { idToken, displayName, returnSecureToken: false });
const setPassword = async (idToken, password) => tokens(await idt("update", { idToken, password, returnSecureToken: true }));
async function lookup(idToken) {
  const d = await idt("lookup", { idToken });
  const u = d.users?.[0];
  if (!u) throw Object.assign(new Error("Session expired."), { status: 401, fatal: true });
  return { uid: u.localId, email: u.email, emailVerified: !!u.emailVerified, displayName: u.displayName || "",
    createdAt: u.createdAt ? new Date(Number(u.createdAt)).toISOString() : null,
    providers: (u.providerUserInfo || []).map((p) => p.providerId) };
}
async function refresh(refreshToken) {
  const d = await call(`${TOKEN_BASE()}/v1/token?key=${KEY()}`, {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: refreshToken }) });
  return { idToken: d.id_token, refreshToken: d.refresh_token, idExpiresAt: Date.now() + Number(d.expires_in || 3600) * 1000 };
}

/* ---- Firestore REST (users/{uid}) ---- */
const docUrl = (uid) => `${FS_BASE()}/v1/projects/${PROJECT()}/databases/(default)/documents/users/${encodeURIComponent(uid)}`;
function decode(v) {
  if (v == null) return null;
  if ("stringValue" in v) return v.stringValue;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return v.doubleValue;
  if ("booleanValue" in v) return v.booleanValue;
  if ("timestampValue" in v) return v.timestampValue;
  if ("nullValue" in v) return null;
  if ("arrayValue" in v) return (v.arrayValue.values || []).map(decode);
  if ("mapValue" in v) return Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, decode(x)]));
  return null;
}
async function getUserDoc(idToken, uid) {
  const r = await fetch(docUrl(uid), { headers: { Authorization: `Bearer ${idToken}` }, signal: AbortSignal.timeout(10000) });
  if (r.status === 404 || r.status === 403) return {};          // missing doc or rules deny: treat as empty profile
  if (!r.ok) throw Object.assign(new Error("Profile store unavailable."), { status: 503 });
  const d = await r.json();
  return Object.fromEntries(Object.entries(d.fields || {}).map(([k, v]) => [k, decode(v)]));
}
async function mergeUserDoc(idToken, uid, data) {        // string fields only (name, email)
  const keys = Object.keys(data);
  const mask = keys.map((k) => `updateMask.fieldPaths=${encodeURIComponent(k)}`).join("&");
  const fields = Object.fromEntries(keys.map((k) => [k, { stringValue: String(data[k]) }]));
  const r = await fetch(`${docUrl(uid)}?${mask}`, { method: "PATCH", signal: AbortSignal.timeout(10000),
    headers: { Authorization: `Bearer ${idToken}`, "Content-Type": "application/json" }, body: JSON.stringify({ fields }) });
  if (!r.ok) throw Object.assign(new Error("Could not save profile."), { status: 503 });
}

// Social sign-in: the browser obtained Firebase tokens from a provider popup. Trust nothing: Google validates the
// ID token (lookup) and the refresh token must belong to the same uid, otherwise the session is refused.
async function verifySocial(idToken, refreshToken) {
  const u = await lookup(idToken);
  const r = await call(`${TOKEN_BASE()}/v1/token?key=${KEY()}`, { method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: refreshToken }) });
  if (r.user_id !== u.uid) throw Object.assign(new Error("Invalid sign-in."), { status: 400, code: "bad_request" });
  return { uid: u.uid, email: u.email, idToken: r.id_token, refreshToken: r.refresh_token, idExpiresAt: Date.now() + Number(r.expires_in || 3600) * 1000, user: u };
}

module.exports = { verifySocial, signIn, signUp, sendVerifyEmail, sendVerifyAndChangeEmail, sendPasswordReset, resetPassword, applyOobCode,
  setDisplayName, setPassword, lookup, refresh, getUserDoc, mergeUserDoc };
