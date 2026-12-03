import crypto from "crypto";
import { required, basePath, accountUrl } from "./env";
import { redisCommand } from "./redis";
import { createSession } from "./session";
import { verifyFirebaseToken } from "./firebaseIdentity";
import { getFirestore, FieldValue } from "firebase-admin/firestore";

type Provider = "google" | "facebook" | "twitter" | "github";
type OAuth2Config = {
  id: string;
  secret: string;
  auth: string;
  token: string;
  scope: string;
  profile: string;
  profileEmail?: string;
};
const oauth2Configs: Record<
  Exclude<Provider, "twitter">,
  () => OAuth2Config
> = {
  google: () => ({
    id: required("GOOGLE_CLIENT_ID"),
    secret: required("GOOGLE_CLIENT_SECRET"),
    auth: "https://accounts.google.com/o/oauth2/v2/auth",
    token: "https://oauth2.googleapis.com/token",
    scope: "openid email profile",
    profile: "https://openidconnect.googleapis.com/v1/userinfo",
  }),
  facebook: () => ({
    id: required("FACEBOOK_APP_ID"),
    secret: required("FACEBOOK_APP_SECRET"),
    auth: "https://www.facebook.com/dialog/oauth",
    token: "https://graph.facebook.com/oauth/access_token",
    scope: "email,public_profile",
    profile: "https://graph.facebook.com/me?fields=id,name,email,picture",
  }),
  github: () => ({
    id: required("GITHUB_CLIENT_ID"),
    secret: required("GITHUB_CLIENT_SECRET"),
    auth: "https://github.com/login/oauth/authorize",
    token: "https://github.com/login/oauth/access_token",
    scope: "read:user user:email",
    profile: "https://api.github.com/user",
    profileEmail: "https://api.github.com/user/emails",
  }),
};
const providers: Provider[] = ["google", "facebook", "twitter", "github"];
const credentials: Record<Provider, [string, string]> = {
  google: ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"],
  facebook: ["FACEBOOK_APP_ID", "FACEBOOK_APP_SECRET"],
  twitter: ["TWITTER_API_KEY", "TWITTER_API_SECRET"],
  github: ["GITHUB_CLIENT_ID", "GITHUB_CLIENT_SECRET"],
};
export function configuredProviders() {
  return providers.filter((p) =>
    credentials[p].every((name) => !!process.env[name]),
  );
}
const callbackUrl = () =>
  `${accountUrl()}${basePath}/api/auth/provider/callback`;
const enc = (v: string) =>
  encodeURIComponent(v).replace(
    /[!'()*]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
  );
function twitterAuthorization(
  method: string,
  url: string,
  extra: Record<string, string>,
  token = "",
  tokenSecret = "",
) {
  const oauth: Record<string, string> = {
    oauth_consumer_key: required("TWITTER_API_KEY"),
    oauth_nonce: crypto.randomBytes(16).toString("hex"),
    oauth_signature_method: "HMAC-SHA1",
    oauth_timestamp: String(Math.floor(Date.now() / 1000)),
    oauth_version: "1.0",
  };
  if (token) oauth.oauth_token = token;
  const all = { ...extra, ...oauth };
  const normalized = Object.keys(all)
    .sort()
    .map((k) => `${enc(k)}=${enc(all[k])}`)
    .join("&");
  const base = [method.toUpperCase(), enc(url), enc(normalized)].join("&");
  const key = `${enc(required("TWITTER_API_SECRET"))}&${enc(tokenSecret)}`;
  oauth.oauth_signature = crypto
    .createHmac("sha1", key)
    .update(base)
    .digest("base64");
  return `OAuth ${Object.entries(oauth)
    .map(([k, v]) => `${enc(k)}="${enc(v)}"`)
    .join(", ")}`;
}
async function beginTwitter() {
  const endpoint = "https://api.twitter.com/oauth/request_token";
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: twitterAuthorization("POST", endpoint, {
        oauth_callback: callbackUrl(),
      }),
    },
    signal: AbortSignal.timeout(15000),
  });
  const data = new URLSearchParams(await response.text()),
    token = data.get("oauth_token"),
    secret = data.get("oauth_token_secret");
  if (
    !response.ok ||
    !token ||
    !secret ||
    data.get("oauth_callback_confirmed") !== "true"
  )
    throw new Error("Twitter could not start sign-in.");
  await redisCommand(
    "SET",
    `account:oauth:twitter:${token}`,
    secret,
    "EX",
    600,
    "NX",
  );
  return `https://api.twitter.com/oauth/authenticate?oauth_token=${encodeURIComponent(token)}`;
}
async function finishTwitter(
  token: string,
  verifier: string,
  tokenSecret: string,
) {
  const endpoint = "https://api.twitter.com/oauth/access_token";
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: twitterAuthorization(
        "POST",
        endpoint,
        { oauth_verifier: verifier },
        token,
        tokenSecret,
      ),
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ oauth_token: token, oauth_verifier: verifier }),
    signal: AbortSignal.timeout(15000),
  });
  const data = new URLSearchParams(await response.text());
  const accessToken = data.get("oauth_token"),
    accessSecret = data.get("oauth_token_secret");
  if (!response.ok || !accessToken || !accessSecret)
    throw new Error("Twitter could not complete sign-in.");
  return { accessToken, accessSecret };
}
const safeStateKey = (state: string) =>
  `account:oauth:${crypto.createHash("sha256").update(state).digest("hex")}`;
export async function beginProviderAuth(providerName: string) {
  if (
    !providers.includes(providerName as Provider) ||
    !configuredProviders().includes(providerName as Provider)
  )
    throw new Error("This sign-in provider is not configured.");
  const provider = providerName as Provider;
  if (provider === "twitter") return beginTwitter();
  const cfg = oauth2Configs[provider]();
  const state = crypto.randomBytes(32).toString("base64url");
  await redisCommand("SET", safeStateKey(state), provider, "EX", 600, "NX");
  const url = new URL(cfg.auth);
  url.searchParams.set("client_id", cfg.id);
  url.searchParams.set("redirect_uri", callbackUrl());
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", cfg.scope);
  url.searchParams.set("state", state);
  if (provider === "google") {
    url.searchParams.set("access_type", "online");
    url.searchParams.set("prompt", "select_account");
  }
  if (provider === "facebook") url.searchParams.set("auth_type", "rerequest");
  return url.toString();
}
async function exchangeCode(
  provider: Exclude<Provider, "twitter">,
  code: string,
) {
  const cfg = oauth2Configs[provider]();
  const params = new URLSearchParams({
    client_id: cfg.id,
    client_secret: cfg.secret,
    code,
    redirect_uri: callbackUrl(),
  });
  const response = await fetch(cfg.token, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    },
    body: params,
    signal: AbortSignal.timeout(15000),
  });
  const data = await response.json();
  if (!response.ok || data.error || !data.access_token)
    throw new Error("The identity provider could not complete sign-in.");
  return String(data.access_token);
}
async function providerEmail(
  provider: Exclude<Provider, "twitter">,
  accessToken: string,
  cfg: OAuth2Config,
  profile: any,
) {
  if (profile.email) return String(profile.email);
  if (provider === "github") {
    const r = await fetch(cfg.profileEmail!, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/vnd.github+json",
      },
      signal: AbortSignal.timeout(10000),
    });
    const emails = await r.json();
    const primary = Array.isArray(emails)
      ? emails.find((e: any) => e.primary && e.verified)
      : null;
    if (primary?.email) return String(primary.email);
  }
  return "";
}
export async function finishProviderAuth(state: string, code: string) {
  if (!state || !code) throw new Error("The provider callback is incomplete.");
  let provider = await redisCommand<string | null>(
    "GETDEL",
    safeStateKey(state),
  );
  let twitterTokens: { accessToken: string; accessSecret: string } | null =
    null;
  if (!provider) {
    const requestSecret = await redisCommand<string | null>(
      "GETDEL",
      `account:oauth:twitter:${state}`,
    );
    if (!requestSecret)
      throw new Error("The sign-in request expired or was already used.");
    twitterTokens = await finishTwitter(state, code, requestSecret);
    provider = "twitter";
  }
  if (!providers.includes(provider as Provider))
    throw new Error("The sign-in request expired or was already used.");
  const p = provider as Provider;
  let providerEmailAddress = "",
    name = "",
    photoURL: any = null,
    accessToken = "";
  if (p === "twitter") {
    accessToken = twitterTokens!.accessToken;
    // Firebase performs the trusted provider-token verification and returns the canonical Firebase identity.
  } else {
    const cfg = oauth2Configs[p]();
    accessToken = await exchangeCode(p, code);
    const profileResponse = await fetch(cfg.profile, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        ...(p === "github" ? { Accept: "application/vnd.github+json" } : {}),
      },
      signal: AbortSignal.timeout(10000),
    });
    if (!profileResponse.ok)
      throw new Error("Unable to retrieve your provider profile.");
    const profile = await profileResponse.json();
    providerEmailAddress = await providerEmail(p, accessToken, cfg, profile);
    name = String(profile.name || profile.login || "").slice(0, 144);
    photoURL =
      profile.picture?.data?.url ||
      profile.avatar_url ||
      profile.picture ||
      null;
  }
  const providerId =
    p === "google"
      ? "google.com"
      : p === "facebook"
        ? "facebook.com"
        : p === "twitter"
          ? "twitter.com"
          : "github.com";
  const apiKey = required("NEXT_PUBLIC_FIREBASE_API_KEY");
  const postBody =
    p === "twitter"
      ? new URLSearchParams({
          oauth_token: twitterTokens!.accessToken,
          oauth_token_secret: twitterTokens!.accessSecret,
          providerId,
        }).toString()
      : new URLSearchParams({
          access_token: accessToken,
          providerId,
        }).toString();
  const firebaseResponse = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        postBody,
        requestUri: callbackUrl(),
        returnSecureToken: true,
        returnIdpCredential: false,
      }),
      signal: AbortSignal.timeout(15000),
    },
  );
  const firebaseData = await firebaseResponse.json();
  if (!firebaseResponse.ok || !firebaseData.idToken)
    throw new Error(
      firebaseData.error?.message ||
        "Firebase could not verify this identity provider.",
    );
  if (!firebaseData.email && !providerEmailAddress)
    throw new Error(
      "Your provider did not share an email address. Enable email access for this application and try again.",
    );
  const decoded = await verifyFirebaseToken(firebaseData.idToken);
  const email = firebaseData.email || providerEmailAddress;
  const db = getFirestore(),
    ref = db.collection("users").doc(decoded.uid),
    snap = await ref.get();
  name = String(name || firebaseData.displayName || "").slice(0, 144);
  await ref.set(
    {
      email,
      name: snap.exists ? snap.data()?.name || name : name,
      displayName: snap.exists ? snap.data()?.displayName || name : name,
      photoURL: photoURL || firebaseData.photoUrl || null,
      updatedAt: FieldValue.serverTimestamp(),
      ...(snap.exists
        ? {}
        : {
            createdAt: FieldValue.serverTimestamp(),
            emailVerified: !!firebaseData.emailVerified,
            preferences: { productUpdates: false },
          }),
    },
    { merge: true },
  );
  await db
    .collection("auditEvents")
    .add({
      type: "auth.provider_login",
      provider: p,
      userId: decoded.uid,
      createdAt: FieldValue.serverTimestamp(),
    });
  const session = await createSession({
    uid: decoded.uid,
    email,
    firebaseIdToken: firebaseData.idToken,
    firebaseRefreshToken: firebaseData.refreshToken,
  });
  const profileData = (await ref.get()).data() || {};
  return {
    session: session.handle,
    expiresAt: session.expiresAt,
    user: {
      uid: decoded.uid,
      email,
      emailVerified: !!firebaseData.emailVerified,
      name: profileData.name || name,
      displayName: profileData.displayName || name,
    },
  };
}
