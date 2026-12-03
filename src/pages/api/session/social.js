const { route, limit, bad } = require("../../../lib/http");
const fb = require("../../../lib/firebase");
const { createSession } = require("../../../lib/session");
const { loadProfile } = require("../../../lib/profile");

// {idToken, refreshToken} from a Firebase provider popup (Google/Facebook/Twitter/GitHub) -> Account session.
export default route(["POST"], async (req, res) => {
  const { idToken, refreshToken } = req.body || {};
  if (typeof idToken !== "string" || typeof refreshToken !== "string" || idToken.length > 4096 || refreshToken.length > 2048) throw bad("Invalid sign-in.");
  await limit(req, "social-ip", null, 30, 900);
  const t = await fb.verifySocial(idToken, refreshToken);
  const doc = await fb.getUserDoc(t.idToken, t.uid);
  if (!doc.email && t.email) await fb.mergeUserDoc(t.idToken, t.uid, { email: t.email, ...(t.user.displayName ? { name: t.user.displayName } : {}) }).catch(() => {});
  const { handle, expiresAt } = await createSession({ uid: t.uid, email: t.email, idToken: t.idToken, refreshToken: t.refreshToken, idExpiresAt: t.idExpiresAt });
  res.status(200).json({ handle, expiresAt, profile: await loadProfile(t) });
});
