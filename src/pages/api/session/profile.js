const { route, limit, bad } = require("../../../lib/http");
const { validEmail } = require("../../../lib/security");
const fb = require("../../../lib/firebase");
const { requireSession, saveSession } = require("../../../lib/session");
const { loadProfile } = require("../../../lib/profile");

// PATCH {name} | {currentPassword,newPassword} | {currentPassword,newEmail}
// Password/email changes re-authenticate with the current password (Firebase "recent login" rule).
export default route(["PATCH"], async (req, res) => {
  const s = await requireSession(req, res);
  if (!s) return;
  const { handle, session } = s;
  const { name, currentPassword, newPassword, newEmail } = req.body || {};
  let message = "Saved.";

  if (typeof name === "string") {
    const n = name.trim().slice(0, 100);
    await fb.mergeUserDoc(session.idToken, session.uid, { name: n });
    await fb.setDisplayName(session.idToken, n).catch(() => {});
  } else if (newPassword !== undefined || newEmail !== undefined) {
    if (!(await fb.lookup(session.idToken)).providers.includes("password")) throw bad("This account signs in with a social provider and has no password.");
    if (typeof currentPassword !== "string" || !currentPassword) throw bad("Enter your current password.");
    await limit(req, "reauth", session.uid, 10, 900);
    const fresh = await fb.signIn(session.email, currentPassword);
    if (newPassword !== undefined) {
      if (typeof newPassword !== "string" || newPassword.length < 6 || newPassword.length > 4096) throw bad("New password must be at least 6 characters.");
      Object.assign(session, await fb.setPassword(fresh.idToken, newPassword));
      await saveSession(handle, session);
      message = "Password updated.";
    } else {
      if (!validEmail(newEmail)) throw bad("Enter a valid email.");
      await fb.sendVerifyAndChangeEmail(fresh.idToken, newEmail);
      message = "Check the new address for a link to confirm the change.";
    }
  } else throw bad("Nothing to update.");

  res.status(200).json({ message, profile: await loadProfile(session) });
});
