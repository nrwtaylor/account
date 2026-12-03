import { useState } from "react";
import { Button, Typography } from "@mui/material";
import { redirectToBilling } from "util/greywolf";

export default function SettingsBilling({ onStatus }) {
  const [busy, setBusy] = useState(false);
  return (
    <>
      <Typography variant="h6" gutterBottom>Billing management</Typography>
      <Typography sx={{ mb: 3 }}>Manage payment methods, invoices and subscriptions in the Stripe billing portal.</Typography>
      <Button variant="contained" size="large" disabled={busy}
        onClick={() => { setBusy(true); redirectToBilling().catch((e) => { setBusy(false); onStatus({ type: "error", message: e.message }); }); }}>
        Manage billing
      </Button>
    </>
  );
}
