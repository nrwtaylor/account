// Boots the built app (run `npm run build` first). No Firebase or Redis needed: pages are client-rendered.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");

const PORT = 3198, BASE = `http://127.0.0.1:${PORT}/account`;
const skip = fs.existsSync(path.join(__dirname, "../.next/BUILD_ID")) ? false : "run `npm run build` first";
let app;
test.before(async () => {
  if (skip) return;
  app = spawn(process.execPath, [path.join(__dirname, "../node_modules/next/dist/bin/next"), "start", "-p", String(PORT)], { cwd: path.join(__dirname, ".."), stdio: "ignore" });
  for (let i = 0; i < 80; i++) { try { if ((await fetch(BASE + "/bridge")).ok) return; } catch {} await new Promise((r) => setTimeout(r, 250)); }
  throw new Error("server did not start");
});
test.after(() => app?.kill());

test("only /bridge can be framed, and only by the same origin", { skip }, async () => {
  const b = await fetch(BASE + "/bridge");
  assert.equal(b.status, 200);
  assert.match(b.headers.get("content-security-policy"), /frame-ancestors 'self'/);
  assert.equal(b.headers.get("x-frame-options"), "SAMEORIGIN");
  for (const p of ["/auth/signin", "/", "/settings/general", "/firebase-action"]) {
    const r = await fetch(BASE + p);
    assert.match(r.headers.get("content-security-policy"), /frame-ancestors 'none'/, p);
    assert.equal(r.headers.get("x-frame-options"), "DENY", p);
    assert.equal(r.headers.get("set-cookie"), null, p);
  }
});

test("static assets stay cacheable; bridge page carries no providers or UI", { skip }, async () => {
  const html = await (await fetch(BASE + "/bridge")).text();
  const chunk = /\/account\/_next\/static\/[^"]+\.js/.exec(html)?.[0];
  assert.ok(chunk);
  const r = await fetch(`http://127.0.0.1:${PORT}${chunk}`);
  assert.notEqual(r.headers.get("cache-control"), "no-store");
  assert.equal(html.includes("MuiCssBaseline"), false);
});
