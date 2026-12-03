import { useState } from "react";
import { Box, Button, CircularProgress, Divider } from "@mui/material";
import { useAuth } from "util/auth";
import { enabledProviders, providerLabel } from "util/social";

export default function AuthSocial({ onAuth, onError, providers = enabledProviders }) {
  const auth = useAuth();
  const [pending, setPending] = useState(null);
  if (!providers.length) return null;
  const go = async (p) => {
    setPending(p);
    try { await onAuth?.(await auth.signinWithProvider(p)); } catch (e) { onError?.(e.message); } finally { setPending(null); }
  };
  return (
    <Box sx={{ mt: 2 }}>
      {providers.map((p) => (
        <Button key={p} variant="outlined" size="large" fullWidth disabled={!!pending} onClick={() => go(p)} sx={{ mb: 1 }}>
          {pending === p ? <CircularProgress size={24} /> : `Continue with ${providerLabel(p)}`}
        </Button>
      ))}
      <Divider sx={{ my: 2 }}>or</Divider>
    </Box>
  );
}
