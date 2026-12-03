// Shared Redis (6.2+ for GETDEL). Fails closed: no in-memory fallback.
const Redis = require("ioredis");

function getRedis() {
  if (!process.env.REDIS_URL) throw Object.assign(new Error("REDIS_URL is not configured"), { status: 503 });
  if (!global.__accountRedis) {
    global.__accountRedis = new Redis(process.env.REDIS_URL, { maxRetriesPerRequest: 2, enableOfflineQueue: false, lazyConnect: false });
    global.__accountRedis.on("error", () => {}); // avoid unhandled event; requests will reject
  }
  return global.__accountRedis;
}
module.exports = { getRedis };
