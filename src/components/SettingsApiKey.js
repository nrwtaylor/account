import React, { useState, useEffect } from "react";
import { apiRequest } from "util/util";
import { useAuth } from "util/auth";
import {
  Box,
  Typography,
  TextField,
  IconButton,
  Alert,
  CircularProgress,
  Button,
  InputAdornment,
} from "@mui/material";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import VisibilityIcon from "@mui/icons-material/Visibility";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";

function SettingsApiKey(props) {
  const auth = useAuth();
  const [apiKey, setApiKey] = useState(null);
  const [loading, setLoading] = useState(true);
  const [masked, setMasked] = useState(true);
  const [copySuccess, setCopySuccess] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchKey();
  }, []);

  const fetchKey = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiRequest("api/greywolf/getSubscriberApiKey", "POST", {
        subscriber: auth.user.uid,
      });
      setApiKey(response.apiKey || null);
    } catch (err) {
      setError(err.message || "Failed to load API key");
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate = async () => {
    setWorking(true);
    setError(null);
    try {
      const response = await apiRequest("api/greywolf/getSubscriberApiKey", "POST", {
        subscriber: auth.user.uid,
      });
      setApiKey(response.apiKey);
      props.onStatus({ type: "success", message: "API key generated" });
    } catch (err) {
      setError(err.message || "Failed to generate key");
    } finally {
      setWorking(false);
    }
  };

  const handleReset = async () => {
    setWorking(true);
    setError(null);
    setShowResetConfirm(false);
    try {
      const response = await apiRequest("api/greywolf/resetSubscriberApiKey", "POST", {
        subscriber: auth.user.uid,
      });
      setApiKey(response.apiKey);
      setMasked(true);
      props.onStatus({ type: "success", message: "API key reset. Update any services using your old key." });
    } catch (err) {
      setError(err.message || "Failed to reset key");
    } finally {
      setWorking(false);
    }
  };

  const handleCopy = () => {
    if (apiKey) {
      navigator.clipboard.writeText(apiKey);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    }
  };

  const displayValue = masked && apiKey
    ? apiKey.replace(/[^-]/g, "•")
    : apiKey || "";

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <>
      <Typography variant="h6" sx={{ mb: 2 }}>
        API Key
      </Typography>

      <Typography variant="body1" sx={{ mb: 3 }}>
        Use your API key to authenticate requests to the API. Keep it secret.
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {apiKey ? (
        <>
          <Box sx={{ display: "flex", gap: 1 }}>
            <TextField
              fullWidth
              value={displayValue}
              size="small"
              InputProps={{
                readOnly: true,
                sx: { fontFamily: "monospace" },
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton onClick={() => setMasked(!masked)} edge="end">
                      {masked ? <VisibilityIcon /> : <VisibilityOffIcon />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />
            <IconButton
              onClick={handleCopy}
              color="primary"
              sx={{ border: 1, borderColor: "divider" }}
              title="Copy key"
            >
              <ContentCopyIcon />
            </IconButton>
          </Box>

          {copySuccess && (
            <Alert severity="success" sx={{ mt: 1 }}>
              Key copied to clipboard!
            </Alert>
          )}

          <Button
            variant="contained"
            color="primary"
            size="large"
            fullWidth
            disabled={working}
            onClick={() => setShowResetConfirm(true)}
            sx={{ mt: 2 }}
          >
            {working ? <CircularProgress size={28} /> : "Reset Key"}
          </Button>

          {showResetConfirm && (
            <Alert
              severity="warning"
              sx={{ mt: 2 }}
              action={
                <Box sx={{ display: "flex", gap: 1 }}>
                  <Button
                    color="inherit"
                    size="small"
                    variant="outlined"
                    onClick={() => setShowResetConfirm(false)}
                    disabled={working}
                    sx={{ fontWeight: "bold", borderWidth: 2, "&:hover": { borderWidth: 2 } }}
                  >
                    Cancel
                  </Button>
                  <Button
                    color="inherit"
                    size="small"
                    variant="contained"
                    onClick={handleReset}
                    disabled={working}
                    sx={{ fontWeight: "bold", backgroundColor: "warning.main", color: "white", "&:hover": { backgroundColor: "warning.dark" } }}
                  >
                    {working ? <CircularProgress size={16} /> : "Reset"}
                  </Button>
                </Box>
              }
            >
              <Typography variant="body1" sx={{ fontWeight: "bold" }}>Reset API Key?</Typography>
              <Typography variant="body2">This will immediately invalidate your existing key. Any services using it will stop working until updated.</Typography>
            </Alert>
          )}
        </>
      ) : (
        <Button
          variant="contained"
          color="primary"
          size="large"
          fullWidth
          disabled={working}
          onClick={handleGenerate}
        >
          {working ? <CircularProgress size={28} /> : "Generate Key"}
        </Button>
      )}
    </>
  );
}

export default SettingsApiKey;
