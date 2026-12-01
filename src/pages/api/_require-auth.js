const { requireSession } = require('../../server/session');
const requireAuth = (fn) => async (req,res) => {
  const session = await requireSession(req,res);
  if (!session) return;
  req.user = { uid: session.uid, email: session.email };
  return fn(req,res);
};
module.exports = requireAuth;
