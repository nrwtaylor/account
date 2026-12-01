import React, { useState, useEffect, useRef } from "react";
import { Box, Button, Typography, Alert } from "@mui/material";
import InfoIcon from "@mui/icons-material/Info";

function EmailNotificationsBug({
  pendingEnable,
  onConfirmEmail,
  onCancelEmail,
showError,
}) {
  const [showEnableConfirm, setShowEnableConfirm] = useState(false);

  // Watch for pendingEnable to show confirmation
  useEffect(() => {
    if (pendingEnable) {
      console.log("EmailNotificationsBug: Showing enable confirmation");
      setShowEnableConfirm(true);
    } else {
      setShowEnableConfirm(false);
    }
  }, [pendingEnable]);

  // User clicked "OK" on enable confirmation
  const handleConfirmEnable = () => {
    console.log("EmailNotificationsBug: User confirmed enable");
    // Call parent to actually enable
    if (onConfirmEmail) {
      onConfirmEmail();
    }
  };

  // User clicked "Cancel" on enable confirmation
  const handleCancelEnable = () => {
    console.log("EmailNotificationsBug: User cancelled enable");
    // Call the parent callback to cancel
    if (onCancelEmail) {
      onCancelEmail();
    }
  };

  // Don't render anything if no confirmation to show
//  if (!showEnableConfirm) {
//    return null;
//  }

// Don't render anything if no confirmation or error to show
if (!showEnableConfirm && !showError) {
  return null;
}

  return (
    <Box sx={{ mt: 2, mb: 2 }}>


    {/* Error message */}
    {showError && (
      <Alert
        severity="error"
        sx={{ mb: showEnableConfirm ? 2 : 0 }}
      >
        <Typography variant="body1" sx={{ fontWeight: "bold" }}>
          Failed to update email settings
        </Typography>
        <Typography variant="body2">
          Please try again shortly.
        </Typography>
      </Alert>
    )}  

    {/* Enable confirmation message */}
    {showEnableConfirm && (
      <Alert
        severity="info"
        icon={<InfoIcon />}
        action={
          <Box sx={{ display: "flex", gap: 1 }}>
            <Button
              color="inherit"
              size="small"
              variant="outlined"
              onClick={handleCancelEnable}
              sx={{
                fontWeight: "bold",
                borderWidth: 2,
                "&:hover": {
                  borderWidth: 2,
                },
              }}
            >
              Cancel
            </Button>
            <Button
              color="inherit"
              size="small"
              variant="contained"
              onClick={handleConfirmEnable}
              sx={{
                fontWeight: "bold",
                backgroundColor: "info.main",
                color: "white",
                "&:hover": {
                  backgroundColor: "info.dark",
                },
              }}
            >
              OK
            </Button>
          </Box>
        }
        sx={{
          "& .MuiAlert-message": {
            width: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          },
        }}
      >
        <Box>
          <Typography variant="body1" sx={{ fontWeight: "bold" }}>
            Enable Email Notifications?
          </Typography>
          <Typography variant="body2">
            Email alerts will be sent to your registered email address when signals are triggered. Please check your spam folder if you don't receive notifications. This feature is under active development - thank you for your patience as we refine the service. You can disable this here at any time.
          </Typography>
        </Box>
      </Alert>
)}
    </Box>
  );
}

export default EmailNotificationsBug;
