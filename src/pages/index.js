import { useEffect, useState } from "react";
import Link from "next/link";
import { Alert, Button, Card, CardContent, Chip, Stack, Typography } from "@mui/material";
import Layout from "components/Layout";
import { Loading } from "components/Status";
import { useRequireAuth } from "util/auth";
import { getSubscriptions } from "util/greywolf";

export default function Overview() {
  const auth = useRequireAuth();
  const { user } = auth;
  const [subs, setSubs] = useState(null);
  const [err, setErr] = useState(null);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (!user) return;
    if (!user.stripeCustomerId) { setSubs([]); return; }
    getSubscriptions(user.stripeCustomerId).then((d) => setSubs(d.subscriptions || [])).catch((e) => { setErr(e.message); setSubs([]); });
  }, [user?.uid, user?.stripeCustomerId]); // eslint-disable-line

  if (!user) return <Layout><Loading /></Layout>;
  return (
    <Layout>
      <Typography variant="h4" component="h1" gutterBottom>Hello{user.name ? `, ${user.name}` : ""}</Typography>
      {!user.emailVerified && (
        <Alert severity="warning" sx={{ mb: 2 }} action={<Button color="inherit" size="small" disabled={sent}
          onClick={() => auth.resendVerification().then(() => setSent(true)).catch((e) => setErr(e.message))}>{sent ? "Sent" : "Resend"}</Button>}>
          Your email address is not verified yet.
        </Alert>
      )}
      {err && <Alert severity="error" sx={{ mb: 2 }}>{err}</Alert>}
      <Stack spacing={2}>
        <Card variant="outlined"><CardContent>
          <Typography variant="h6">Profile</Typography>
          <Typography>{user.email} {user.emailVerified && <Chip size="small" color="success" label="Verified" />}</Typography>
          {user.createdAt && <Typography variant="body2" color="text.secondary">Member since {new Date(user.createdAt).toLocaleDateString()}</Typography>}
          <Button component={Link} href="/settings/general" sx={{ mt: 1 }}>Edit profile</Button>
        </CardContent></Card>
        <Card variant="outlined"><CardContent>
          <Typography variant="h6">Subscriptions</Typography>
          {subs === null ? <Loading /> : subs.length === 0 ? <Typography color="text.secondary">No active subscriptions.</Typography> :
            subs.map((s) => <Typography key={s.subscriptionId}>{s.name || s.itemId || s.productId} <Chip size="small" label={s.subscriptionStatus} /></Typography>)}
          <Button component={Link} href="/settings/subscriptions" sx={{ mt: 1 }}>Manage subscriptions</Button>
        </CardContent></Card>
      </Stack>
    </Layout>
  );
}
