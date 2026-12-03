const { route, limit, bad } = require("../../../lib/http");
const { validEmail } = require("../../../lib/security");
const fb = require("../../../lib/firebase");
const { createSession } = require("../../../lib/session");
const { loadProfile } = require("../../../lib/profile");

export default route(["POST"], async (req, res) => {
  const { email, password, name } = req.body || {};
  if (!validEmail(email)) throw bad("Enter a valid email.");
  if (typeof password !== "string" || password.length < 6 || password.length > 4096) throw bad("Password must be at least 6 characters.");
  const cleanName = typeof name === "string" ? name.trim().slice(0, 100) : "";
  await limit(req, "register-ip", null, 10, 3600);
  const t = await fb.signUp(email, password);
  // Same user document subscription-site creates on signup ({ email }), plus name.
  await fb.mergeUserDoc(t.idToken, t.uid, cleanName ? { email: t.email, name: cleanName } : { email: t.email }).catch(() => {});
  if (cleanName) await fb.setDisplayName(t.idToken, cleanName).catch(() => {});
  await fb.sendVerifyEmail(t.idToken).catch(() => {});
  const { handle, expiresAt } = await createSession(t);
  res.status(201).json({ handle, expiresAt, profile: await loadProfile(t) });
});
