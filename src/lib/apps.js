// Application registry: a JSON file (no database). Add an app by editing the file; no code changes.
const fs = require("fs");
const path = require("path");
const { isSha256Hex } = require("./security");

let cache = { mtime: 0, apps: [] };
function loadApps() {
  const file = path.resolve(process.cwd(), process.env.ACCOUNT_APPS_FILE || "config/apps.json");
  let st;
  try { st = fs.statSync(file); } catch { return []; }
  if (st.mtimeMs !== cache.mtime) {
    const list = JSON.parse(fs.readFileSync(file, "utf8"));
    cache = { mtime: st.mtimeMs, apps: list.filter((a) => a && a.id && Array.isArray(a.redirectUris) && isSha256Hex(a.clientSecretHash)) };
  }
  return cache.apps;
}
const getApp = (id) => loadApps().find((a) => a.id === id && a.enabled !== false) || null;
module.exports = { loadApps, getApp };
