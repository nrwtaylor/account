const { route, limit, bad } = require("../../../lib/http");
const fb = require("../../../lib/firebase");

// Completes Firebase email links: {mode:'verifyEmail'|'verifyAndChangeEmail', oobCode} or {mode:'resetPassword', oobCode, password}
export default route(["POST"], async (req, res) => {
  const { mode, oobCode, password } = req.body || {};
  if (typeof oobCode !== "string" || !oobCode || oobCode.length > 512) throw bad("Invalid link.");
  await limit(req, "action", null, 20, 900);
  if (mode === "verifyEmail" || mode === "verifyAndChangeEmail") await fb.applyOobCode(oobCode);
  else if (mode === "resetPassword") {
    if (typeof password !== "string" || password.length < 6 || password.length > 4096) throw bad("Password must be at least 6 characters.");
    await fb.resetPassword(oobCode, password);
  } else throw bad("Unsupported action.");
  res.status(200).json({ ok: true });
});
