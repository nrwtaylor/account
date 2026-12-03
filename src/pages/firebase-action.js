// Target of Firebase email links (verify email, reset password, confirm email change).
// Set Firebase console > Authentication > Templates > Customize action URL to https://<domain>/account/firebase-action
import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { Alert, Box, Button, TextField, Typography } from "@mui/material";
import Layout from "components/Layout";
import { Loading } from "components/Status";
import { getFirebase } from "util/firebase";
import { friendly } from "util/auth";

export default function FirebaseAction() {
  const router = useRouter();
  const { mode, oobCode } = router.query;
  const [state, setState] = useState("idle");        // idle | working | done | error
  const [msg, setMsg] = useState("");
  const [password, setPassword] = useState("");
  const verify = mode === "verifyEmail" || mode === "verifyAndChangeEmail";

  const run = async (fn) => {
    setState("working");
    try { await fn(await getFirebase()); setState("done"); } catch (e) { setMsg(friendly(e)); setState("error"); }
  };
  useEffect(() => { if (router.isReady && verify && oobCode) run(({ A, auth }) => A.applyActionCode(auth, oobCode)); }, [router.isReady]); // eslint-disable-line

  if (!router.isReady || state === "working") return <Layout signedIn={false}><Loading /></Layout>;
  if (!oobCode || !(verify || mode === "resetPassword")) return <Layout signedIn={false}><Alert severity="error">This link is not valid.</Alert></Layout>;

  return (
    <Layout signedIn={false}>
      <Box sx={{ maxWidth: 400, mx: "auto" }}>
        {state === "error" && <Alert severity="error" sx={{ mb: 2 }}>{msg}</Alert>}
        {state === "done" && <Alert severity="success" sx={{ mb: 2 }}>{verify ? "Your email address is confirmed." : "Your password has been changed."}</Alert>}
        {mode === "resetPassword" && state !== "done" && (
          <Box component="form" onSubmit={(e) => { e.preventDefault(); run(({ A, auth }) => A.confirmPasswordReset(auth, oobCode, password)); }}>
            <Typography variant="h5" sx={{ mb: 1 }}>Choose a new password</Typography>
            <TextField label="New password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} fullWidth required autoComplete="new-password" margin="normal" />
            <Button type="submit" variant="contained" fullWidth>Change password</Button>
          </Box>
        )}
        {(state === "done" || state === "error") && <Button component={Link} href="/auth/signin" sx={{ mt: 2 }}>Go to sign in</Button>}
      </Box>
    </Layout>
  );
}
