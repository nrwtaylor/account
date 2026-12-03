const { route } = require("../../lib/http");
const { getRedis } = require("../../lib/redis");
const { loadApps } = require("../../lib/apps");

export default route(["GET"], async (req, res) => {
  const checks = { firebase: !!(process.env.FIREBASE_API_KEY && process.env.FIREBASE_PROJECT_ID), redis: false, apps: loadApps().length };
  try { checks.redis = (await getRedis().ping()) === "PONG"; } catch {}
  const ready = checks.firebase && checks.redis;
  res.status(ready ? 200 : 503).json({ status: ready ? "ready" : "unavailable", ...checks });
});
