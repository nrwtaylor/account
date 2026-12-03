import { useState } from "react";
import { Alert, Box, Button, CircularProgress, Link as MuiLink, TextField, Typography } from "@mui/material";
import Link from "next/link";
import { useAuth } from "util/auth";
import AuthSocial from "components/AuthSocial";

const titles = { signin: "Sign in", signup: "Create account", forgotpass: "Reset password" };

// `onDone(profile)` runs after a successful sign in / sign up. `next` carries a query string through the links.
export default function AuthForm({ type, onDone, query = "" }) {
  const auth = useAuth();
  const [f, setF] = useState({ name: "", email: "", password: "" });
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(auth.notice);
  const [sent, setSent] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault(); setPending(true); setError(null);
    try {
      if (type === "forgotpass") { await auth.sendReset(f.email); setSent(true); }
      else { const p = type === "signup" ? await auth.signup(f.email, f.password, f.name) : await auth.signin(f.email, f.password); await onDone?.(p); }
    } catch (err) { setError(err.message); } finally { setPending(false); }
  }

  return (
    <Box component="form" onSubmit={submit} sx={{ maxWidth: 400, mx: "auto" }} noValidate>
      <Typography variant="h5" component="h1" sx={{ mb: 2 }}>{titles[type]}</Typography>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {sent && <Alert severity="success" sx={{ mb: 2 }}>If an account exists for that address, a reset link is on its way.</Alert>}
      {type !== "forgotpass" && <AuthSocial onAuth={(p) => onDone?.(p)} onError={setError} />}
      {type === "signup" && <TextField label="Name" value={f.name} onChange={set("name")} fullWidth margin="normal" autoComplete="name" />}
      <TextField label="Email" type="email" value={f.email} onChange={set("email")} fullWidth margin="normal" required autoComplete="email" />
      {type !== "forgotpass" && <TextField label="Password" type="password" value={f.password} onChange={set("password")} fullWidth margin="normal" required
        autoComplete={type === "signup" ? "new-password" : "current-password"} />}
      <Button type="submit" variant="contained" size="large" fullWidth disabled={pending} sx={{ mt: 2 }}>
        {pending ? <CircularProgress size={24} /> : titles[type]}
      </Button>
      <Box sx={{ mt: 2, display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 1 }}>
        {type !== "signin" && <MuiLink component={Link} href={`/auth/signin${query}`}>Sign in</MuiLink>}
        {type !== "signup" && <MuiLink component={Link} href={`/auth/signup${query}`}>Create account</MuiLink>}
        {type !== "forgotpass" && <MuiLink component={Link} href={`/auth/forgotpass${query}`}>Forgot password?</MuiLink>}
      </Box>
    </Box>
  );
}
