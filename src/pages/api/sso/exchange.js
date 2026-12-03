const { route, limit, bad } = require("../../../lib/http");
const { sha256, secretMatchesHash, isOpaqueHandle } = require("../../../lib/security");
const { getApp } = require("../../../lib/apps");
const { getRedis } = require("../../../lib/redis");

// Server-to-server. Header: Authorization: Bearer <app client secret>. Body: {code, applicationId, redirectUri}.
// Returns identity (uid/email/emailVerified/name) and, for apps registered with issueAccessToken, a short-lived greywolf user token.
export default route(["POST"], async (req, res) => {
  await limit(req, "exchange", null, 120, 60);
  const { code, applicationId, redirectUri } = req.body || {};
  const app = typeof applicationId === "string" ? getApp(applicationId) : null;
  const secret = /^Bearer (\S+)$/.exec(req.headers.authorization || "")?.[1];
  if (!app || !secretMatchesHash(secret, app.clientSecretHash)) return res.status(401).json({ error: "invalid_client", message: "Invalid client." });
  if (!isOpaqueHandle(code)) throw bad("Invalid code.");

  const raw = await getRedis().getdel(`account:code:${sha256(code)}`);   // atomic single use
  if (!raw) throw bad("Invalid or expired code.");
  const rec = JSON.parse(raw);
  if (rec.applicationId !== app.id || rec.redirectUri !== redirectUri) throw bad("Invalid or expired code.");
  res.status(200).json({ uid: rec.uid, email: rec.email, emailVerified: rec.emailVerified, name: rec.name || "",
    ...(rec.accessToken ? { accessToken: rec.accessToken, expiresAt: rec.expiresAt } : {}) });
});
