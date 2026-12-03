const { route, limit, bad } = require("../../../lib/http");
const { validEmail } = require("../../../lib/security");
const fb = require("../../../lib/firebase");
const { createSession } = require("../../../lib/session");
const { loadProfile } = require("../../../lib/profile");

export default route(["POST"], async (req, res) => {
  const { email, password } = req.body || {};
  if (!validEmail(email) || typeof password !== "string" || !password || password.length > 4096) throw bad("Enter a valid email and password.");
  await limit(req, "login-ip", null, 30, 900);
  await limit(req, "login-email", email.toLowerCase(), 10, 900);
  const t = await fb.signIn(email, password);
  const { handle, expiresAt } = await createSession(t);
  res.status(200).json({ handle, expiresAt, profile: await loadProfile(t) });
});
