// Entry point for other apps: /account/sso?applicationId=...&redirectUri=...&state=...
// Signs the user in (if needed), asks the server for a single-use code, then redirects to the registered callback.
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/router";
import { Alert, Button, Typography } from "@mui/material";
import Layout from "components/Layout";
import AuthForm from "components/AuthForm";
import { Loading } from "components/Status";
import { useAuth } from "util/auth";
import { accountApi } from "util/session";

export default function Sso() {
  const router = useRouter();
  const { user } = useAuth();
  const [error, setError] = useState(null);
  const { applicationId, redirectUri, state } = router.query;
  const ready = router.isReady && typeof applicationId === "string" && typeof redirectUri === "string";

  const go = useCallback(async () => {
    setError(null);
    try {
      const d = await accountApi("/sso/authorize", { method: "POST", body: { applicationId, redirectUri, state } });
      window.location.replace(d.redirectUrl);
    } catch (e) { setError(e); }
  }, [applicationId, redirectUri, state]);

  useEffect(() => { if (ready && user) go(); }, [ready, user, go]);

  if (!router.isReady) return <Layout signedIn={false}><Loading /></Layout>;
  if (!ready) return <Layout signedIn={false}><Alert severity="error">Missing application or callback.</Alert></Layout>;
  if (error?.code === "email_not_verified") return (
    <Layout signedIn={false}>
      <Alert severity="warning" sx={{ mb: 2 }}>Verify your email address to continue, then try again.</Alert>
      <Button variant="outlined" onClick={() => accountApi("/session/verify-email", { method: "POST" }).catch(() => {})}>Resend verification email</Button>{" "}
      <Button onClick={go}>I verified it</Button>
    </Layout>
  );
  if (error) return <Layout signedIn={false}><Alert severity="error">{error.message}</Alert></Layout>;
  if (user) return <Layout signedIn={false}><Loading /><Typography align="center">Returning you to the application…</Typography></Layout>;
  return <Layout signedIn={false}><AuthForm type="signin" onDone={() => {}} query={`?${new URLSearchParams(router.query)}`} /></Layout>;
}
