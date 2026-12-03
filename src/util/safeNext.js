// Post-login redirect targets must be same-origin paths. Anything else is ignored (open-redirect protection).
function safeNext(next) {
  if (typeof next !== "string" || next.length === 0 || next.length > 2000) return null;
  if (!next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return null;
  if (/[\u0000-\u001f\u007f\\]/.test(next)) return null;           // control chars and backslashes
  try { const u = new URL(next, "http://x.invalid"); if (u.origin !== "http://x.invalid") return null; } catch { return null; }
  return next;
}
module.exports = { safeNext };
