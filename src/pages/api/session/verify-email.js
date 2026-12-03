const { route, limit } = require("../../../lib/http");
const fb = require("../../../lib/firebase");
const { requireSession } = require("../../../lib/session");

export default route(["POST"], async (req, res) => {
  const s = await requireSession(req, res);
  if (!s) return;
  await limit(req, "verify", s.session.uid, 5, 3600);
  await fb.sendVerifyEmail(s.session.idToken);
  res.status(200).json({ ok: true });
});
