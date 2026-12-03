// Server-side session: opaque handle -> Redis record holding the Firebase tokens.
const { getRedis } = require("./redis");
const { sha256, opaqueHandle, isOpaqueHandle } = require("./security");
const fb = require("./firebase");

const ttl = () => { const n = Number(process.env.SESSION_TTL_SECONDS || 28800); return Number.isFinite(n) ? Math.min(2592000, Math.max(300, Math.floor(n))) : 28800; };
const key = (handle) => `account:session:${sha256(handle)}`;

async function createSession(t) {            // t: {uid,email,idToken,refreshToken,idExpiresAt}
  const handle = opaqueHandle(), seconds = ttl(), now = Date.now();
  const rec = { ...t, createdAt: now, expiresAt: now + seconds * 1000 };
  await getRedis().set(key(handle), JSON.stringify(rec), "EX", seconds, "NX");
  return { handle, expiresAt: rec.expiresAt };
}
async function readSession(handle) {
  if (!isOpaqueHandle(handle)) return null;
  const raw = await getRedis().get(key(handle));
  if (!raw) return null;
  const s = JSON.parse(raw);
  if (s.expiresAt <= Date.now()) { await destroySession(handle); return null; }
  return s;
}
async function saveSession(handle, s) {
  const left = Math.max(60, Math.floor((s.expiresAt - Date.now()) / 1000));
  await getRedis().set(key(handle), JSON.stringify(s), "EX", left);
}
async function destroySession(handle) { if (isOpaqueHandle(handle)) await getRedis().del(key(handle)); }

function bearer(req) {
  const m = /^Bearer (\S+)$/.exec(req.headers.authorization || "");
  return m && isOpaqueHandle(m[1]) ? m[1] : null;
}

// Returns {handle, session} with a Firebase ID token valid for >60s, or null (and revokes) if it cannot be refreshed.
async function requireSession(req, res) {
  const handle = bearer(req);
  const s = handle && await readSession(handle);
  if (!s) { res.status(401).json({ error: "session_expired", message: "Please sign in again." }); return null; }
  if (s.idExpiresAt - Date.now() < 60000) {
    try { Object.assign(s, await fb.refresh(s.refreshToken)); await saveSession(handle, s); }
    catch { await destroySession(handle); res.status(401).json({ error: "session_expired", message: "Please sign in again." }); return null; }
  }
  return { handle, session: s };
}

module.exports = { createSession, readSession, saveSession, destroySession, requireSession, bearer };
