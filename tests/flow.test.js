// End-to-end: real `next start`, real Redis, fake Firebase. Run `npm run build` first. Skips if redis-server is missing.
const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("http");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawn, spawnSync } = require("child_process");
const { sha256 } = require("../src/lib/security");

const hasRedis = spawnSync("redis-server", ["--version"]).status === 0;
const hasBuild = fs.existsSync(path.join(__dirname, "../.next/BUILD_ID"));
const RPORT = 6391, FPORT = 9199, APORT = 3199, BASE = `http://127.0.0.1:${APORT}/account`;
const SECRET = "app-secret-123", CB = "https://example.com/app/cb";

// ---- fake Firebase (Identity Toolkit + Secure Token + Firestore) ----
const users = new Map(), byToken = new Map(), docs = new Map(); let n = 0;
const issue = (u) => { const idToken = `id-${u.uid}-${++n}`, refreshToken = `rt-${u.uid}`; byToken.set(idToken, u); return { localId: u.uid, email: u.email, idToken, refreshToken, expiresIn: "3600" }; };
const fake = http.createServer((req, res) => {
  let raw = ""; req.on("data", (c) => (raw += c)); req.on("end", () => {
    const send = (code, body) => { res.writeHead(code, { "Content-Type": "application/json" }); res.end(JSON.stringify(body)); };
    const fail = (m) => send(400, { error: { message: m } });
    const url = new URL(req.url, "http://x");
    const bearer = (req.headers.authorization || "").replace("Bearer ", "");
    if (url.pathname.startsWith("/v1/projects/")) {
      const uid = decodeURIComponent(url.pathname.split("/").pop());
      if (!byToken.has(bearer)) return send(403, {});
      if (req.method === "GET") return docs.has(uid) ? send(200, { fields: docs.get(uid) }) : send(404, {});
      docs.set(uid, { ...(docs.get(uid) || {}), ...JSON.parse(raw).fields }); return send(200, {});
    }
    if (url.pathname === "/v1/token") { const u = [...users.values()].find((x) => `rt-${x.uid}` === new URLSearchParams(raw).get("refresh_token")); return u ? send(200, { id_token: issue(u).idToken, refresh_token: `rt-${u.uid}`, expires_in: "3600", user_id: u.uid }) : fail("INVALID_REFRESH_TOKEN"); }
    if (url.pathname === "/auth/token") {
      const u = byToken.get(bearer);
      return u ? send(200, { data: { accessToken: `gw-${u.uid}-${++n}`, expiresAt: Date.now() + 900000 }, error: null }) : send(401, { status: "error" });
    }
    const m = url.pathname.split(":")[1]; const b = raw ? JSON.parse(raw) : {};
    if (m === "signUp") { if (users.has(b.email)) return fail("EMAIL_EXISTS"); const u = { uid: `u${users.size + 1}`, email: b.email, password: b.password, verified: false }; users.set(b.email, u); return send(200, issue(u)); }
    if (m === "signInWithPassword") { const u = users.get(b.email); return u && u.password === b.password ? send(200, issue(u)) : fail("INVALID_LOGIN_CREDENTIALS"); }
    if (m === "lookup") { const u = byToken.get(b.idToken); return u ? send(200, { users: [{ localId: u.uid, email: u.email, emailVerified: u.verified, createdAt: "1700000000000", providerUserInfo: (u.providers || ["password"]).map((providerId) => ({ providerId })) }] }) : fail("INVALID_ID_TOKEN"); }
    if (m === "update") { const u = byToken.get(b.idToken); if (u && b.password) u.password = b.password; return send(200, u ? issue(u) : {}); }
    if (m === "sendOobCode") return send(200, {});
    return fail("UNKNOWN");
  });
});

let redis, app, appsFile;
const call = async (p, { method = "GET", body, handle, headers = {} } = {}) => {
  const r = await fetch(BASE + p, { method, headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...(handle ? { Authorization: `Bearer ${handle}` } : {}), ...headers }, body: body ? JSON.stringify(body) : undefined });
  assert.equal(r.headers.get("set-cookie"), null, `no cookies may be set (${p})`);
  return { status: r.status, body: await r.json().catch(() => ({})) };
};
const wait = async (fn) => { for (let i = 0; i < 80; i++) { try { if (await fn()) return; } catch {} await new Promise((r) => setTimeout(r, 250)); } throw new Error("timeout"); };

const skip = !hasRedis ? "redis-server not installed" : !hasBuild ? "run `npm run build` first" : false;

test.before(async () => {
  if (skip) return;
  await new Promise((r) => fake.listen(FPORT, r));
  redis = spawn("redis-server", ["--port", String(RPORT), "--save", "", "--appendonly", "no"], { stdio: "ignore" });
  appsFile = path.join(os.tmpdir(), `apps-${process.pid}.json`);
  fs.writeFileSync(appsFile, JSON.stringify([
    { id: "app1", name: "App One", redirectUris: [CB], clientSecretHash: sha256(SECRET), issueAccessToken: true },
    { id: "plain", name: "Plain", redirectUris: [CB], clientSecretHash: sha256(SECRET) },
    { id: "off", enabled: false, redirectUris: [CB], clientSecretHash: sha256(SECRET) },
  ]));
  app = spawn(process.execPath, [path.join(__dirname, "../node_modules/next/dist/bin/next"), "start", "-p", String(APORT)], { cwd: path.join(__dirname, ".."), stdio: "ignore", env: { ...process.env,
    REDIS_URL: `redis://127.0.0.1:${RPORT}`, FIREBASE_API_KEY: "k", FIREBASE_PROJECT_ID: "p", ACCOUNT_APPS_FILE: appsFile,
    FIREBASE_IDENTITY_BASE: `http://127.0.0.1:${FPORT}`, FIREBASE_SECURETOKEN_BASE: `http://127.0.0.1:${FPORT}`, FIREBASE_FIRESTORE_BASE: `http://127.0.0.1:${FPORT}`, GREYWOLF_URL: `http://127.0.0.1:${FPORT}` } });
  await wait(async () => (await call("/api/health")).status === 200);
});
test.after(() => { app?.kill(); redis?.kill(); fake.close(); fs.rmSync(appsFile || "", { force: true }); });

test("register, session, token, logout", { skip }, async () => {
  const reg = await call("/api/session/register", { method: "POST", body: { email: "a@b.co", password: "secret1", name: "Ann" } });
  assert.equal(reg.status, 201);
  const h = reg.body.handle;
  assert.match(h, /^[A-Za-z0-9_-]{43}$/);                       // opaque, not a JWT
  assert.equal(reg.body.profile.name, "Ann");
  assert.equal((await call("/api/session")).status, 401);
  assert.equal((await call("/api/session", { handle: "x".repeat(43) })).status, 401);
  assert.equal((await call("/api/session", { handle: h })).body.profile.email, "a@b.co");
  const tk = (await call("/api/session/token", { method: "POST", handle: h })).body;
  assert.match(tk.accessToken, /^gw-/);                         // greywolf user token
  assert.equal(JSON.stringify(tk).includes("id-"), false);      // no Firebase token reaches the browser
  assert.equal((await call("/api/session/token", { method: "POST" })).status, 401);
  // Redis holds only a hash of the handle
  const rc = new (require("ioredis"))(`redis://127.0.0.1:${RPORT}`);
  const keys = await rc.keys("account:session:*"); rc.disconnect();
  assert.ok(keys.every((k) => !k.includes(h)));
  assert.equal((await call("/api/session", { method: "DELETE", handle: h })).status, 200);
  assert.equal((await call("/api/session", { handle: h })).status, 401);   // revoked
});

test("login: bad credentials rejected, good accepted, password change", { skip }, async () => {
  assert.equal((await call("/api/session/login", { method: "POST", body: { email: "a@b.co", password: "wrong" } })).status, 400);
  const ok = await call("/api/session/login", { method: "POST", body: { email: "a@b.co", password: "secret1" } });
  assert.equal(ok.status, 200);
  const bad = await call("/api/session/profile", { method: "PATCH", handle: ok.body.handle, body: { currentPassword: "nope", newPassword: "newpass1" } });
  assert.equal(bad.status, 400);
  const good = await call("/api/session/profile", { method: "PATCH", handle: ok.body.handle, body: { currentPassword: "secret1", newPassword: "newpass1" } });
  assert.equal(good.status, 200);
  assert.equal((await call("/api/session/login", { method: "POST", body: { email: "a@b.co", password: "newpass1" } })).status, 200);
});

test("password reset always answers the same", { skip }, async () => {
  const a = await call("/api/auth/reset", { method: "POST", body: { email: "a@b.co" } });
  const b = await call("/api/auth/reset", { method: "POST", body: { email: "nobody@b.co" } });
  assert.deepEqual([a.status, a.body], [b.status, b.body]);
});

test("SSO: registration, verified email, single-use code, binding", { skip }, async () => {
  const login = await call("/api/session/login", { method: "POST", body: { email: "a@b.co", password: "newpass1" } });
  const handle = login.body.handle;
  const authorize = (body) => call("/api/sso/authorize", { method: "POST", handle, body });
  assert.equal((await authorize({ applicationId: "nope", redirectUri: CB })).status, 400);               // unregistered
  assert.equal((await authorize({ applicationId: "off", redirectUri: CB })).status, 400);                // disabled
  assert.equal((await authorize({ applicationId: "app1", redirectUri: CB + "/" })).status, 400);         // inexact callback
  assert.equal((await call("/api/sso/authorize", { method: "POST", body: { applicationId: "app1", redirectUri: CB } })).status, 401); // no session
  assert.equal((await authorize({ applicationId: "app1", redirectUri: CB })).status, 403);               // email not verified
  users.get("a@b.co").verified = true;

  const a = await authorize({ applicationId: "app1", redirectUri: CB, state: "st8" });
  assert.equal(a.status, 200);
  const u = new URL(a.body.redirectUrl);
  assert.equal(u.origin + u.pathname, CB); assert.equal(u.searchParams.get("state"), "st8");
  const code = u.searchParams.get("code");
  const ex = (b, secret = SECRET) => call("/api/sso/exchange", { method: "POST", body: b, headers: { Authorization: `Bearer ${secret}` } });

  assert.equal((await ex({ code, applicationId: "app1", redirectUri: CB }, "wrong")).status, 401);       // bad client secret does not burn the code
  const good = await ex({ code, applicationId: "app1", redirectUri: CB });
  assert.equal(good.status, 200);
  assert.deepEqual([good.body.uid, good.body.email, good.body.emailVerified], ["u1", "a@b.co", true]);
  assert.equal(JSON.stringify(good.body).includes("id-"), false);                                         // no Firebase token leaks
  assert.match(good.body.accessToken, /^gw-u1-/);                                                         // opted-in app gets a greywolf token
  const pc = new URL((await authorize({ applicationId: "plain", redirectUri: CB })).body.redirectUrl).searchParams.get("code");
  const plain = await ex({ code: pc, applicationId: "plain", redirectUri: CB });
  assert.equal(plain.status, 200); assert.equal("accessToken" in plain.body, false);                      // not opted in: identity only
  assert.equal((await ex({ code, applicationId: "app1", redirectUri: CB })).status, 400);                 // replay

  const c2 = new URL((await authorize({ applicationId: "app1", redirectUri: CB })).body.redirectUrl).searchParams.get("code");
  assert.equal((await ex({ code: c2, applicationId: "app1", redirectUri: "https://evil.com/cb" })).status, 400);  // wrong callback
  assert.equal((await ex({ code: c2, applicationId: "app1", redirectUri: CB })).status, 400);             // and it was consumed anyway
});

test("social sign-in: popup tokens become a session; forged or mismatched tokens are refused", { skip }, async () => {
  const g = { uid: "g1", email: "g@x.co", verified: true, providers: ["google.com"] };
  users.set(g.email, g);
  const t = issue(g);
  const ok = await call("/api/session/social", { method: "POST", body: { idToken: t.idToken, refreshToken: t.refreshToken } });
  assert.equal(ok.status, 200);
  assert.match(ok.body.handle, /^[A-Za-z0-9_-]{43}$/);
  assert.equal(ok.body.profile.hasPassword, false);
  assert.equal((await call("/api/session", { handle: ok.body.handle })).body.profile.uid, "g1");
  // someone else's refresh token with my id token
  const other = users.get("a@b.co");
  assert.equal((await call("/api/session/social", { method: "POST", body: { idToken: t.idToken, refreshToken: `rt-${other.uid}` } })).status, 400);
  // forged id token
  assert.equal((await call("/api/session/social", { method: "POST", body: { idToken: "forged", refreshToken: t.refreshToken } })).status, 400);
  assert.equal((await call("/api/session/social", { method: "POST", body: {} })).status, 400);
  // no password to change on a social-only account
  const pw = await call("/api/session/profile", { method: "PATCH", handle: ok.body.handle, body: { currentPassword: "x", newPassword: "newpass1" } });
  assert.equal(pw.status, 400);
});
