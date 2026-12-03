// Tiny route wrapper: method check, JSON errors, never logs bodies/headers.
const { getRedis } = require("./redis");
const { clientIp } = require("./security");

function route(methods, fn) {
  return async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    if (!methods.includes(req.method)) { res.setHeader("Allow", methods.join(", ")); return res.status(405).json({ error: "method_not_allowed" }); }
    try { return await fn(req, res); }
    catch (e) {
      const status = e.status || 500;
      if (status >= 500) console.error("account api error:", req.url, e.code || e.message);
      return res.status(status).json({ error: e.code || "error", message: status >= 500 ? "Service unavailable." : e.message });
    }
  };
}

// Fixed-window limiter in Redis. Throws 429.
async function limit(req, name, id, max, windowSec) {
  const k = `account:rl:${name}:${id || clientIp(req)}`;
  const r = getRedis();
  const n = await r.incr(k);
  if (n === 1) await r.expire(k, windowSec);
  if (n > max) throw Object.assign(new Error("Too many attempts. Try again later."), { status: 429, code: "rate_limited" });
}

const bad = (message) => Object.assign(new Error(message), { status: 400, code: "bad_request" });
module.exports = { route, limit, bad };
