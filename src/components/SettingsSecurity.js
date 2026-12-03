import { useState } from "react";
import { Box, Button, TextField, Typography } from "@mui/material";
import { useAuth } from "util/auth";

export default function SettingsSecurity({ onStatus }) {
  const auth = useAuth();
  const [cur, setCur] = useState(""); const [next, setNext] = useState(""); const [again, setAgain] = useState("");
  async function submit(e) {
    e.preventDefault();
    if (next !== again) return onStatus({ type: "error", message: "New passwords do not match." });
    try { onStatus({ type: "success", message: await auth.updateProfile({ currentPassword: cur, newPassword: next }) }); setCur(""); setNext(""); setAgain(""); }
    catch (err) { onStatus({ type: "error", message: err.message }); }
  }
  if (!auth.user.hasPassword) return <Typography>You sign in with {auth.user.providers.map((p) => p.replace(".com", "")).join(", ")}, so there is no password to change here.</Typography>;
  return (
    <>
      <Typography variant="h6" gutterBottom>Change password</Typography>
      <Box component="form" onSubmit={submit} sx={{ maxWidth: 400 }}>
        <TextField label="Current password" type="password" value={cur} onChange={(e) => setCur(e.target.value)} fullWidth margin="normal" required autoComplete="current-password" />
        <TextField label="New password" type="password" value={next} onChange={(e) => setNext(e.target.value)} fullWidth margin="normal" required autoComplete="new-password" />
        <TextField label="Confirm new password" type="password" value={again} onChange={(e) => setAgain(e.target.value)} fullWidth margin="normal" required autoComplete="new-password" />
        <Button type="submit" variant="contained">Change password</Button>
      </Box>
    </>
  );
}
