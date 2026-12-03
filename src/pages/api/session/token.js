const { route } = require("../../../lib/http");
const { requireSession } = require("../../../lib/session");

// Returns a fresh Firebase ID token so the front end can call subscription-site's api/greywolf/* exactly as before.
// The browser keeps it in memory only. The refresh token never leaves Redis.
export default route(["POST"], async (req, res) => {
  const s = await requireSession(req, res);
  if (!s) return;
  res.status(200).json({ idToken: s.session.idToken, idExpiresAt: s.session.idExpiresAt, uid: s.session.uid });
});
