import React, { useState, useEffect, useCallback, useRef } from "react";
import { Box, Button, Typography, Alert } from "@mui/material";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import InfoIcon from "@mui/icons-material/Info";
import { useLiveData } from "../util/LiveDataContext";

function LiveDataBug({
  pendingEnable,
  onConfirmLiveData,
  onCancelLiveData,
  onDisableLiveData,
  inactivityTimeout = 5 * 60 * 1000, // 5 minutes default
  autoDisableTimeout = 20 * 1000, // 20 seconds default
showError,
userSubscription
}) {
  const { setTabVisibility, disableFetching, enableFetching, liveDataEnabled } =
    useLiveData(userSubscription.subscriptionId);

  const [showWarning, setShowWarning] = useState(false);
  const [showEnableConfirm, setShowEnableConfirm] = useState(false);
  const [countdown, setCountdown] = useState(20);
  const [isDisabled, setIsDisabled] = useState(false);
  const [showActivityDetected, setShowActivityDetected] = useState(false);

  const lastActivityRef = useRef(Date.now());
  const inactivityTimerRef = useRef(null);
  const autoDisableTimerRef = useRef(null);
  const countdownIntervalRef = useRef(null);
  const tabWasHiddenRef = useRef(false);
  const showWarningRef = useRef(false);
  const isDisabledRef = useRef(false);

  // Keep refs in sync with state
  useEffect(() => {
    showWarningRef.current = showWarning;
  }, [showWarning]);

  useEffect(() => {
    isDisabledRef.current = isDisabled;
  }, [isDisabled]);

  // Watch for pendingEnable to show confirmation
  useEffect(() => {
    if (pendingEnable) {
      console.log("LiveDataBug: Showing enable confirmation");
      setShowEnableConfirm(true);
    } else {
      setShowEnableConfirm(false);
    }
  }, [pendingEnable]);

  // Update last activity time
  const updateActivity = useCallback(() => {
    lastActivityRef.current = Date.now();

    // If warning is showing and user is active, dismiss it
    if (showWarningRef.current && !isDisabledRef.current) {
      setShowActivityDetected(true);
      setShowWarning(false);
      clearTimeout(autoDisableTimerRef.current);
      clearInterval(countdownIntervalRef.current);

      setTimeout(() => {
        setShowActivityDetected(false);
      }, 3000);
    }
  }, []);

  // Debug logging
  useEffect(() => {
    const debugInterval = setInterval(() => {
      const timeSinceActivity = Date.now() - lastActivityRef.current;
      console.log(
        "LiveDataBug DEBUG: Time since activity:",
        timeSinceActivity,
        "ms, Threshold:",
        inactivityTimeout,
        "ms"
      );
    }, 2000);

    return () => clearInterval(debugInterval);
  }, [inactivityTimeout]);

  // Show warning and start auto-disable countdown
  const triggerWarning = useCallback(() => {
    console.log("LiveDataBug: Triggering warning");

    // Clear any existing timers first
    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current);
    }
    if (autoDisableTimerRef.current) {
      clearTimeout(autoDisableTimerRef.current);
    }

    const countdownSeconds = Math.floor(autoDisableTimeout / 1000);

    setShowWarning(true);
    setIsDisabled(false);
    setCountdown(countdownSeconds);

    // Start countdown display - using a local variable to avoid closure issues
    let currentCount = countdownSeconds;
    countdownIntervalRef.current = setInterval(() => {
      currentCount = currentCount - 1;
      console.log("LiveDataBug: Countdown tick", currentCount);
      setCountdown(currentCount);

      if (currentCount <= 0) {
        clearInterval(countdownIntervalRef.current);
      }
    }, 1000);

    // Auto-disable after timeout
    autoDisableTimerRef.current = setTimeout(() => {
      console.log("LiveDataBug: Auto-disabling live data due to inactivity");
      clearInterval(countdownIntervalRef.current);
      disableFetching();
      setIsDisabled(true);
      setCountdown(0);
    }, autoDisableTimeout);
  }, [autoDisableTimeout, disableFetching]);

  // Check inactivity
  const checkInactivity = useCallback(() => {
    const timeSinceActivity = Date.now() - lastActivityRef.current;

    if (timeSinceActivity >= inactivityTimeout && !showWarningRef.current) {
      console.log("LiveDataBug: Inactivity detected, showing warning");
      triggerWarning();
    }
  }, [inactivityTimeout, triggerWarning]);

  // Handle tab visibility change

  const handleVisibilityChange = useCallback(() => {
    const isVisible = !document.hidden;

    setTabVisibility(isVisible);

    if (document.hidden) {
      tabWasHiddenRef.current = true;
      console.log("LiveDataBug: Tab hidden");
    } else {
      console.log("LiveDataBug: Tab visible");

      if (tabWasHiddenRef.current) {
        // If live data was paused due to inactivity, quietly resume
        if (isDisabledRef.current) {
          console.log("LiveDataBug: Quietly resuming paused live data");
          setIsDisabled(false);
          setShowWarning(false);
          enableFetching();
          lastActivityRef.current = Date.now(); // Reset activity timer
        } else {
          // Tab was hidden but no pause - show warning
          if (!showWarningRef.current) {
            console.log(
              "LiveDataBug: Tab visible again after being hidden, showing warning"
            );
            triggerWarning();
          }
        }
      }

      tabWasHiddenRef.current = false;
    }
  }, [triggerWarning, setTabVisibility, enableFetching]);

  // User clicked "Continue" on inactivity warning
  const handleContinue = () => {
    console.log("LiveDataBug: User clicked continue");
    setIsDisabled(false);
    setShowWarning(false);
    enableFetching();
    updateActivity();
  };

  // User clicked "OK" on enable confirmation
  const handleConfirmEnable = () => {
    console.log("LiveDataBug: User confirmed enable");
    // Call parent to actually enable
    if (onConfirmLiveData) {
      onConfirmLiveData();
    }
    lastActivityRef.current = Date.now(); // Reset activity timer
  };

  // User clicked "Cancel" on enable confirmation
  const handleCancelEnable = () => {
    console.log("LiveDataBug: User cancelled enable");
    // Call the parent callback to cancel
    if (onCancelLiveData) {
      onCancelLiveData();
    }
  };

  // Setup activity listeners
  useEffect(() => {
console.log("LiveDataBug liveDataEnabled", liveDataEnabled);
    if (!liveDataEnabled) {
      // Only clear warning if not showing disabled message
      if (!isDisabledRef.current) {
        setShowWarning(false);
        setIsDisabled(false);
      }
      clearTimeout(inactivityTimerRef.current);
      clearTimeout(autoDisableTimerRef.current);
      clearInterval(countdownIntervalRef.current);
      return;
    }

    const events = [
      "mousedown",
      "mousemove",
      "keypress",
      "scroll",
      "touchstart",
      "click",
    ];

    events.forEach((event) => {
      document.addEventListener(event, updateActivity, { passive: true });
    });

    inactivityTimerRef.current = setInterval(checkInactivity, 10000); // Check every 10 seconds

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      events.forEach((event) => {
        document.removeEventListener(event, updateActivity);
      });
      clearInterval(inactivityTimerRef.current);
      clearTimeout(autoDisableTimerRef.current);
      clearInterval(countdownIntervalRef.current);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [
    liveDataEnabled,
    updateActivity,
    checkInactivity,
    handleVisibilityChange,
  ]);

  // Don't render anything if no messages to show
//  if (!showWarning && !showActivityDetected && !showEnableConfirm) {
//    return null;
//  }

// Don't render anything if no messages to show
if (!showWarning && !showActivityDetected && !showEnableConfirm && !showError) {
  return null;
}

  return (
    <Box sx={{ mt: 2, mb: 2 }}>

    {/* Error message */}
    {showError && (
      <Alert
        severity="error"
        sx={{ mb: (showActivityDetected || showWarning || showEnableConfirm) ? 2 : 0 }}
      >
        <Typography variant="body1" sx={{ fontWeight: "bold" }}>
          Failed to update live data settings
        </Typography>
        <Typography variant="body2">
          Please try again shortly.
        </Typography>
      </Alert>
    )}


      {/* Activity detected message */}
      {showActivityDetected && (
        <Alert severity="success" sx={{ mb: showWarning || showEnableConfirm ? 2 : 0 }}>
          <Typography variant="body2">
            Activity detected, continuing live data session.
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
            mb: showWarning ? 2 : 0,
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
              Enable Live Data?
            </Typography>
            <Typography variant="body2">
              Live data will automatically refresh every 30 seconds. This may consume additional bandwidth and system resources.
            </Typography>
          </Box>
        </Alert>
      )}

      {/* Inactivity warning/disabled message */}
      {showWarning && (
        <Alert
          severity={isDisabled ? "error" : "warning"}
          icon={<WarningAmberIcon />}
          action={
            <Button
              color="inherit"
              size="small"
              variant="outlined"
              onClick={handleContinue}
              sx={{
                fontWeight: "bold",
                borderWidth: 2,
                "&:hover": {
                  borderWidth: 2,
                },
              }}
            >
              {isDisabled ? "Resume Live Data" : "Continue Live Data"}
            </Button>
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
              {isDisabled
                ? "Live data disabled due to inactivity"
                : "Are you still there?"}
            </Typography>
            {!isDisabled && (
              <Typography variant="body2">
                Live data will be disabled in {countdown} second
                {countdown !== 1 ? "s" : ""}.
              </Typography>
            )}
          </Box>
        </Alert>
      )}
    </Box>
  );
}

export default LiveDataBug;
