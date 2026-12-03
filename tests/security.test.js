const test = require("node:test");
const assert = require("node:assert/strict");
const s = require("../src/lib/security");

test("session handle is 256-bit opaque, never a JWT", () => {
  const h = s.opaqueHandle();
  assert.ok(s.isOpaqueHandle(h));
  assert.equal(h.includes("."), false);
  assert.notEqual(h, s.opaqueHandle());
  assert.equal(s.isOpaqueHandle("a.b.c"), false);
  assert.equal(s.isOpaqueHandle(h + "x"), false);
});

test("redirect URIs match exactly (no prefix, case or query tricks)", () => {
  const app = { redirectUris: ["https://example.com/app/cb"] };
  assert.ok(s.isRegisteredRedirect(app, "https://example.com/app/cb"));
  for (const bad of ["https://example.com/app/cb/", "https://example.com/app/cb?x=1", "https://example.com/app/cb#x",
    "https://evil.com/app/cb", "https://example.com.evil.com/app/cb", "HTTPS://example.com/app/cb", "", undefined, null])
    assert.equal(s.isRegisteredRedirect(app, bad), false, String(bad));
  assert.equal(s.isRegisteredRedirect(null, "https://example.com/app/cb"), false);
});

test("client secret compares by SHA-256 hash in constant time", () => {
  const hash = s.sha256("topsecret");
  assert.ok(s.secretMatchesHash("topsecret", hash));
  assert.ok(s.secretMatchesHash("topsecret", hash.toUpperCase()));
  assert.equal(s.secretMatchesHash("nope", hash), false);
  assert.equal(s.secretMatchesHash("", hash), false);
  assert.equal(s.secretMatchesHash("topsecret", "not-a-hash"), false);
  assert.equal(s.secretMatchesHash(hash, hash), false);   // presenting the hash itself must not work
});

test("buildRedirect appends code and state", () => {
  const u = new URL(s.buildRedirect("https://example.com/cb?a=1", { code: "c", state: "s&x", skip: undefined }));
  assert.equal(u.searchParams.get("code"), "c");
  assert.equal(u.searchParams.get("state"), "s&x");
  assert.equal(u.searchParams.get("a"), "1");
  assert.equal(u.searchParams.has("skip"), false);
});
