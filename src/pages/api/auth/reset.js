const { route, limit, bad } = require("../../../lib/http");
const { validEmail } = require("../../../lib/security");
const fb = require("../../../lib/firebase");

// Always the same answer, so it cannot be used to discover which emails have accounts.
export default route(["POST"], async (req, res) => {
  const { email } = req.body || {};
  if (!validEmail(email)) throw bad("Enter a valid email.");
  await limit(req, "reset-ip", null, 10, 3600);
  await limit(req, "reset-email", email.toLowerCase(), 3, 3600);
  await fb.sendPasswordReset(email).catch(() => {});
  res.status(200).json({ ok: true });
});
