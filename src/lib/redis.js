// Shared Redis (6.2+ for GETDEL). Fails closed: no in-memory fallback.
const Redis = require("ioredis");

function getRedis() {
  if (!process.env.REDIS_URL) throw Object.assign(new Error("REDIS_URL is not configured"), { status: 503 });
  if (!global.__accountRedis) {
    const r = new Redis(process.env.REDIS_URL, {
      // Commands issued while the first connection is still opening (or reconnecting) wait in a queue
      // instead of failing; if Redis stays unreachable they error out after 2 retries -> HTTP 503.
      enableOfflineQueue: true,
      maxRetriesPerRequest: 2,
      connectTimeout: 3000,
      retryStrategy: (times) => Math.min(times * 200, 2000),
    });
    let logged = false;
    r.on("error", (e) => { if (!logged) { logged = true; console.error("account redis:", e.code || e.message); } });
    r.on("ready", () => { logged = false; });
    global.__accountRedis = r;
  }
  return global.__accountRedis;
}
module.exports = { getRedis };
