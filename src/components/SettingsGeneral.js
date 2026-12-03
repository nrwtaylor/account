import { useState } from "react";
import { Box, Button, TextField, Typography } from "@mui/material";
import { useAuth } from "util/auth";

export default function SettingsGeneral({ onStatus }) {
  const auth = useAuth();
  const [name, setName] = useState(auth.user.name || "");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const run = (body, after) => async (e) => {
    e.preventDefault();
    try { onStatus({ type: "success", message: await auth.updateProfile(body()) }); after?.(); } catch (err) { onStatus({ type: "error", message: err.message }); }
  };
  return (
    <>
      <Typography variant="h6" gutterBottom>Profile</Typography>
      <Box component="form" onSubmit={run(() => ({ name }))} sx={{ mb: 4, maxWidth: 400 }}>
        <TextField label="Name" value={name} onChange={(e) => setName(e.target.value)} fullWidth margin="normal" />
        <Button type="submit" variant="contained">Save</Button>
      </Box>
      {auth.user.hasPassword && <>
      <Typography variant="h6" gutterBottom>Email address</Typography>
      <Typography variant="body2" sx={{ mb: 1 }}>Current: {auth.user.email}. We email the new address a link to confirm the change.</Typography>
      <Box component="form" onSubmit={run(() => ({ newEmail: email, currentPassword: pw }), () => setPw(""))} sx={{ maxWidth: 400 }}>
        <TextField label="New email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} fullWidth margin="normal" required autoComplete="email" />
        <TextField label="Current password" type="password" value={pw} onChange={(e) => setPw(e.target.value)} fullWidth margin="normal" required autoComplete="current-password" />
        <Button type="submit" variant="outlined">Change email</Button>
      </Box></>}
    </>
  );
}
