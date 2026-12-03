const { route } = require("../../../lib/http");
const { requireSession, destroySession } = require("../../../lib/session");
const { loadProfile } = require("../../../lib/profile");

export default route(["GET", "DELETE"], async (req, res) => {
  const s = await requireSession(req, res);
  if (!s) return;
  if (req.method === "DELETE") { await destroySession(s.handle); return res.status(200).json({ ok: true }); }
  res.status(200).json({ expiresAt: s.session.expiresAt, profile: await loadProfile(s.session) });
});
