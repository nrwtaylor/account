const { route } = require("../../../lib/http");
const { requireSession } = require("../../../lib/session");
const { mintUserToken } = require("../../../lib/greywolf");

// Returns a short-lived greywolf user token for api/greywolf/* and browndog. Kept in browser memory only.
// Firebase tokens never leave the server: the Firebase ID token stays in Redis and is exchanged for this.
export default route(["POST"], async (req, res) => {
  const s = await requireSession(req, res);
  if (!s) return;
  const t = await mintUserToken(s.session.idToken);
  res.status(200).json({ accessToken: t.accessToken, expiresAt: t.expiresAt, uid: s.session.uid });
});
