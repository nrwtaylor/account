const { route, bad } = require("../../../lib/http");
const { isRegisteredRedirect, buildRedirect, sha256, opaqueHandle } = require("../../../lib/security");
const { getApp } = require("../../../lib/apps");
const { requireSession } = require("../../../lib/session");
const { getRedis } = require("../../../lib/redis");
const fb = require("../../../lib/firebase");
const { mintUserToken } = require("../../../lib/greywolf");

// Browser (with Account session) asks for a short-lived single-use code for a registered app + exact callback.
export default route(["POST"], async (req, res) => {
  const s = await requireSession(req, res);
  if (!s) return;
  const { applicationId, redirectUri, state } = req.body || {};
  const app = typeof applicationId === "string" ? getApp(applicationId) : null;
  if (!app || !isRegisteredRedirect(app, redirectUri)) throw bad("Unknown application or callback URL.");
  if (state !== undefined && (typeof state !== "string" || state.length > 512)) throw bad("Invalid state.");

  const u = await fb.lookup(s.session.idToken);
  if (app.requireVerifiedEmail !== false && !u.emailVerified)
    return res.status(403).json({ error: "email_not_verified", message: "Verify your email address to continue." });

  // Opt-in per app (issueAccessToken): the app's server also receives a short-lived greywolf user token.
  const grant = app.issueAccessToken === true ? await mintUserToken(s.session.idToken) : null;

  const code = opaqueHandle();
  await getRedis().set(`account:code:${sha256(code)}`, JSON.stringify({
    applicationId: app.id, redirectUri, uid: u.uid, email: u.email, emailVerified: u.emailVerified, name: u.displayName,
    ...(grant ? { accessToken: grant.accessToken, expiresAt: grant.expiresAt } : {}),
  }), "EX", 90, "NX");
  res.status(200).json({ applicationName: app.name || app.id, redirectUrl: buildRedirect(redirectUri, { code, state }) });
});
