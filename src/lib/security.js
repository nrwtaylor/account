// Pure helpers (no I/O) so they can be unit-tested with `node --test`.
const crypto = require("crypto");

const sha256 = (v) => crypto.createHash("sha256").update(String(v)).digest("hex");

// 256-bit random, base64url => 43 chars. Never a JWT (no dots).
const opaqueHandle = () => crypto.randomBytes(32).toString("base64url");
const isOpaqueHandle = (v) => typeof v === "string" && /^[A-Za-z0-9_-]{43}$/.test(v);

const isSha256Hex = (v) => typeof v === "string" && /^[a-fA-F0-9]{64}$/.test(v);

// Constant-time compare of the sha256 of a presented secret against a stored hex digest.
function secretMatchesHash(presented, storedHash) {
  if (typeof presented !== "string" || !presented || !isSha256Hex(storedHash)) return false;
  const a = Buffer.from(sha256(presented), "hex");
  const b = Buffer.from(String(storedHash).toLowerCase(), "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// Exact string match against registered callbacks. No prefix/wildcard/normalisation tricks.
function isRegisteredRedirect(app, redirectUri) {
  return !!app && typeof redirectUri === "string" && Array.isArray(app.redirectUris) &&
    app.redirectUris.includes(redirectUri);
}

function buildRedirect(redirectUri, params) {
  const u = new URL(redirectUri);
  for (const [k, v] of Object.entries(params)) if (v != null) u.searchParams.set(k, String(v));
  return u.toString();
}

// Nginx must set X-Real-IP from $remote_addr (see deploy/nginx-account.conf); never trust client-supplied X-Forwarded-For.
function clientIp(req) {
  return String(req.headers["x-real-ip"] || req.socket?.remoteAddress || "unknown");
}

const validEmail = (e) => typeof e === "string" && e.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

module.exports = { sha256, opaqueHandle, isOpaqueHandle, isSha256Hex, secretMatchesHash, isRegisteredRedirect, buildRedirect, clientIp, validEmail };
