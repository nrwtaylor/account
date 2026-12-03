import { useEffect, useState } from "react";
import { Box, Button, TextField, Typography } from "@mui/material";
import { Loading } from "components/Status";
import { useAuth } from "util/auth";
import { getSubscriberApiKey, resetSubscriberApiKey } from "util/greywolf";

export default function SettingsApiKey({ onStatus }) {
  const { user } = useAuth();
  const [key, setKey] = useState(undefined);
  const [show, setShow] = useState(false);
  const act = (fn, msg) => async () => {
    try { const d = await fn(user.uid); setKey(d.apiKey || null); setShow(false); msg && onStatus({ type: "success", message: msg }); }
    catch (e) { onStatus({ type: "error", message: e.message }); if (key === undefined) setKey(null); }
  };
  useEffect(() => { act(getSubscriberApiKey)(); }, []); // eslint-disable-line
  if (key === undefined) return <Loading />;
  return (
    <>
      <Typography variant="h6" gutterBottom>API key</Typography>
      {key ? <TextField fullWidth value={show ? key : "•".repeat(Math.min(key.length, 32))} InputProps={{ readOnly: true }} sx={{ mb: 2 }} />
           : <Typography sx={{ mb: 2 }}>You do not have an API key yet.</Typography>}
      <Box sx={{ display: "flex", gap: 1 }}>
        {key && <Button onClick={() => setShow(!show)}>{show ? "Hide" : "Show"}</Button>}
        {!key && <Button variant="contained" onClick={act(getSubscriberApiKey, "API key generated.")}>Generate</Button>}
        {key && <Button color="error" onClick={() => window.confirm("Reset the key? Services using the old key will stop working.") && act(resetSubscriberApiKey, "API key reset.")()}>Reset</Button>}
      </Box>
    </>
  );
}
