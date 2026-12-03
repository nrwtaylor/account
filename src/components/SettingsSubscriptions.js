import { useEffect, useState } from "react";
import { Box, Button, Card, CardContent, Chip, Stack, Typography } from "@mui/material";
import { Loading } from "components/Status";
import { useAuth } from "util/auth";
import { cancelSubscription, getStripeProducts, getSubscriptions, redirectToCheckout } from "util/greywolf";

export default function SettingsSubscriptions({ onStatus }) {
  const { user } = useAuth();
  const [subs, setSubs] = useState(null);
  const [products, setProducts] = useState(null);

  const load = () => {
    (user.stripeCustomerId ? getSubscriptions(user.stripeCustomerId).then((d) => d.subscriptions || []) : Promise.resolve([]))
      .then(setSubs).catch((e) => { onStatus({ type: "error", message: e.message }); setSubs([]); });
  };
  useEffect(() => {
    load();
    getStripeProducts().then((d) => setProducts((d.products || []).filter(Boolean))).catch((e) => { onStatus({ type: "error", message: e.message }); setProducts([]); });
  }, []); // eslint-disable-line

  const cancel = async (id) => {
    if (!window.confirm("Cancel this subscription at the end of the billing period?")) return;
    try { await cancelSubscription(id); onStatus({ type: "success", message: "Subscription cancelled." }); load(); }
    catch (e) { onStatus({ type: "error", message: e.message }); }
  };
  const subscribe = (priceId) => redirectToCheckout(priceId).catch((e) => onStatus({ type: "error", message: e.message }));

  if (subs === null || products === null) return <Loading />;
  const owned = new Set(subs.map((s) => s.price_id));
  const price = (p) => p?.defaultPrice ? `${(p.defaultPrice.unit_amount / 100).toFixed(2)} ${String(p.defaultPrice.currency).toUpperCase()}${p.defaultPrice.recurring ? ` / ${p.defaultPrice.recurring.interval}` : ""}` : "";
  return (
    <>
      <Typography variant="h6" gutterBottom>Your subscriptions</Typography>
      <Stack spacing={2} sx={{ mb: 4 }}>
        {subs.length === 0 && <Typography color="text.secondary">You have no subscriptions.</Typography>}
        {subs.map((s) => (
          <Card variant="outlined" key={s.subscriptionId}><CardContent sx={{ display: "flex", alignItems: "center", gap: 2, flexWrap: "wrap" }}>
            <Box sx={{ flexGrow: 1 }}><Typography>{s.name || products.find((p) => p.productId === s.productId)?.name || s.itemId || s.productId}</Typography>
              <Chip size="small" label={s.subscriptionStatus} color={s.subscriptionStatus === "Active" ? "success" : "default"} /></Box>
            {s.subscriptionStatus === "Active" && <Button color="error" onClick={() => cancel(s.subscriptionId)}>Cancel</Button>}
          </CardContent></Card>
        ))}
      </Stack>
      <Typography variant="h6" gutterBottom>Available plans</Typography>
      <Stack spacing={2}>
        {products.map((p) => (
          <Card variant="outlined" key={p.priceId}><CardContent sx={{ display: "flex", alignItems: "center", gap: 2, flexWrap: "wrap" }}>
            <Box sx={{ flexGrow: 1 }}><Typography>{p.name}</Typography><Typography variant="body2" color="text.secondary">{price(p)}</Typography></Box>
            <Button variant="contained" disabled={owned.has(p.priceId)} onClick={() => subscribe(p.priceId)}>{owned.has(p.priceId) ? "Subscribed" : "Subscribe"}</Button>
          </CardContent></Card>
        ))}
      </Stack>
    </>
  );
}
