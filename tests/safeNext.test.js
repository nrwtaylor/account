const test = require("node:test");
const assert = require("node:assert/strict");
const { safeNext } = require("../src/util/safeNext");

test("safeNext allows same-origin paths", () => {
  for (const ok of ["/", "/reports", "/reports/a?b=1#c", "/account/settings/billing"]) assert.equal(safeNext(ok), ok);
});
test("safeNext rejects everything that could leave the origin", () => {
  for (const bad of ["//evil.com", "/\\evil.com", "https://evil.com", "http://evil.com/x", "javascript:alert(1)", "evil.com", "", " /x",
    "/x\nSet-Cookie: a=b", "/\\\\evil.com", "/%5Cevil.com".replace("%5C", "\\"), null, undefined, 42, "/" + "a".repeat(2001)])
    assert.equal(safeNext(bad), null, JSON.stringify(bad));
});
