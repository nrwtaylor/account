// Enabled social buttons, e.g. NEXT_PUBLIC_AUTH_PROVIDERS=google,facebook,twitter,github (also enable each in Firebase console).
const NAMES = { google: "Google", facebook: "Facebook", twitter: "Twitter", github: "GitHub" };
export const enabledProviders = (process.env.NEXT_PUBLIC_AUTH_PROVIDERS || "")
  .split(",").map((s) => s.trim().toLowerCase()).filter((s) => NAMES[s]);
export const providerLabel = (id) => NAMES[id];
