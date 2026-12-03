// Server-side call to greywolf: a verified Firebase ID token in, a short-lived greywolf user token out.
// Account never holds greywolf's signing secret and apps never see Firebase tokens.
async function mintUserToken(idToken) {
  const base = process.env.GREYWOLF_URL;
  if (!base) throw Object.assign(new Error("GREYWOLF_URL is not configured"), { status: 503 });
  const r = await fetch(`${base.replace(/\/+$/, "")}/auth/token`, {
    method: "POST", headers: { Authorization: `Bearer ${idToken}`, "Content-Type": "application/json" }, body: "{}",
    signal: AbortSignal.timeout(8000),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d?.data?.accessToken) throw Object.assign(new Error("Could not get an access token."), { status: 503, code: "token_unavailable" });
  return { accessToken: d.data.accessToken, expiresAt: d.data.expiresAt };
}
module.exports = { mintUserToken };
