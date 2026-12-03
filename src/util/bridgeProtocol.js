// Message handling for /bridge, kept free of Firebase and DOM so it can be unit-tested.
// Only the embedding parent window, on this exact origin, is ever answered.
const T = { HELLO: "account:hello", GET_TOKEN: "account:getToken", SIGN_OUT: "account:signOut", AUTH: "account:auth", TOKEN: "account:token", RESULT: "account:result" };

function createBridgeHandler({ origin, parent, post, getToken, signOut, getUser }) {
  return async function onMessage(event) {
    if (!event || event.origin !== origin || event.source !== parent) return;
    const m = event.data;
    if (!m || typeof m !== "object" || typeof m.type !== "string") return;
    const id = typeof m.id === "string" && m.id.length <= 64 ? m.id : null;
    try {
      if (m.type === T.HELLO) return post({ type: T.AUTH, user: getUser() });
      if (m.type === T.GET_TOKEN && id) {
        const t = await getToken(m.forceRefresh === true);
        return post(t ? { type: T.TOKEN, id, ok: true, token: t.token, expiresAt: t.expiresAt }
                      : { type: T.TOKEN, id, ok: false, code: "auth/no-user", error: "Not signed in." });
      }
      if (m.type === T.SIGN_OUT && id) { await signOut(); return post({ type: T.RESULT, id, ok: true }); }
    } catch (e) {
      if (id) post({ type: m.type === T.SIGN_OUT ? T.RESULT : T.TOKEN, id, ok: false, code: e?.code, error: "Request failed." });
    }
  };
}
module.exports = { T, createBridgeHandler };
