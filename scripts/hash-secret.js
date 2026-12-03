// Usage: npm run hash-secret -- <raw secret>
// Keep the raw secret in the target app's backend secret manager; put only the hash in config/apps.json.
const crypto = require("crypto");
const raw = process.argv[2];
if (!raw) { console.error("usage: npm run hash-secret -- <raw secret>"); process.exit(1); }
console.log(crypto.createHash("sha256").update(raw).digest("hex"));
