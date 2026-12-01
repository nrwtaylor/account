import React, { useState, useEffect } from "react";
import { Box, Button, Typography, Alert, TextField, CircularProgress, Divider, IconButton } from "@mui/material";
import InfoIcon from "@mui/icons-material/Info";
import WarningIcon from "@mui/icons-material/Warning";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CloseIcon from "@mui/icons-material/Close";

function SubscriptionBug({
  pendingView,
  onClose,
  userSubscription,
  product,
  onCancelSubscription,
  fetchSubscriptionDetails,
  applySubscriptionCoupon,
}) {
  const [showView, setShowView] = useState(false);
  const [subscriptionDetails, setSubscriptionDetails] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  
  // Coupon state
  const [couponCode, setCouponCode] = useState('');
  const [isApplyingCoupon, setIsApplyingCoupon] = useState(false);
  const [couponError, setCouponError] = useState(null);
  const [couponSuccess, setCouponSuccess] = useState(false);
  
  // Cancel state
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelError, setCancelError] = useState(null);
  const [cancelSuccess, setCancelSuccess] = useState(false);

  // Watch for pendingView to show the bug
  useEffect(() => {
    if (pendingView) {
      console.log("SubscriptionBug: Showing subscription view");
      setShowView(true);
      setShowCancelConfirm(false);
      setCancelSuccess(false);
      loadSubscriptionDetails();
    } else {
      setShowView(false);
      setShowCancelConfirm(false);
    }
  }, [pendingView]);

  const loadSubscriptionDetails = async () => {
    setLoadingDetails(true);
    try {
      const details = await fetchSubscriptionDetails(userSubscription.subscriptionId);
      console.log("SubscriptionBug: Loaded details", details);
      setSubscriptionDetails(details);
    } catch (err) {
      console.error("SubscriptionBug: Error loading details", err);
    } finally {
      setLoadingDetails(false);
    }
  };

  const formatDate = (date) => {
    if (!date) return 'N/A';
    const d = new Date(date);
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  };

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;
    
    setIsApplyingCoupon(true);
    setCouponError(null);
    setCouponSuccess(false);

    try {
      const result = await applySubscriptionCoupon(userSubscription.subscriptionId, couponCode);
      console.log("SubscriptionBug: Coupon applied", result);
      
      setCouponSuccess(true);
      setCouponCode('');
      
      // Reload subscription details to show updated pricing
      await loadSubscriptionDetails();
      
      setTimeout(() => setCouponSuccess(false), 5000);
    } catch (err) {
//alert(JSON.stringify(err,null,2))
      console.error("SubscriptionBug: Error applying coupon", err);
      setCouponError(err.message || "Invalid coupon code");
      setTimeout(() => setCouponError(null), 5000);
    } finally {
      setIsApplyingCoupon(false);
    }
  };

  const handleCancelClick = () => {
    console.log("SubscriptionBug: User clicked Cancel Subscription");
    setShowCancelConfirm(true);
  };

  const handleCancelBack = () => {
    console.log("SubscriptionBug: User cancelled the cancellation");
    setShowCancelConfirm(false);
    setCancelError(null);
  };

  const handleConfirmCancel = async () => {
    console.log("SubscriptionBug: User confirmed cancellation");
    setIsCancelling(true);
    setCancelError(null);

    try {
      await onCancelSubscription(userSubscription.subscriptionId);
      console.log("SubscriptionBug: Subscription cancelled successfully");
      
      setCancelSuccess(true);
      setShowCancelConfirm(false);
      
      // Close after 2 seconds
      setTimeout(() => {
        if (onClose) onClose();
      }, 2000);
    } catch (err) {
      console.error("SubscriptionBug: Error cancelling subscription", err);
      setCancelError(err.message || "Failed to cancel subscription. Please try again.");
      setIsCancelling(false);
    }
  };

  const handleClose = () => {
    console.log("SubscriptionBug: User closed view");
    if (onClose) onClose();
  };

  // Don't render if not showing
  if (!showView) {
    return null;
  }

  const activeCoupon = subscriptionDetails?.active_coupon;
  const monthsSubscribed = subscriptionDetails?.months_subscribed || 0;
  const currentPrice = subscriptionDetails?.current_price || 0;
  const originalPrice = subscriptionDetails?.original_price || 0;
  const currency = subscriptionDetails?.currency || 'USD';

  const userFriendlyCoupon = subscriptionDetails?.user_friendly_code;

  return (
    <Box sx={{ mt: 2, mb: 2 }}>
      {/* Loading State */}
      {loadingDetails && (
        <Alert severity="info" icon={<CircularProgress size={20} />}>
          <Typography variant="body1">Loading subscription details...</Typography>
        </Alert>
      )}

      {/* Main View - Subscription Details */}
      {!loadingDetails && !cancelSuccess && (
        <Alert
          severity="info"
          icon={<InfoIcon />}
          sx={{
            "& .MuiAlert-message": {
              width: "100%",
            },
          }}
        >
          <Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
              <Typography variant="h6" sx={{ fontWeight: "bold" }}>
                Subscription Details
              </Typography>
              <IconButton
                size="small"
                onClick={handleClose}
                sx={{ 
                  ml: 1,
                  mt: -0.5,
                  color: 'inherit',
                }}
              >
                <CloseIcon fontSize="small" />
              </IconButton>
            </Box>

            {/* Subscription Info Grid */}
            <Box sx={{ mb: 2 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                <Typography variant="body2" color="textSecondary">Status</Typography>
                <Typography variant="body2" sx={{ fontWeight: "bold" }}>
                  {subscriptionDetails?.status.toUpperCase() || 'Active'}
                </Typography>
              </Box>

              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                <Typography variant="body2" color="textSecondary">Started</Typography>
                <Typography variant="body2">
                  {formatDate(subscriptionDetails?.start_date)}
                </Typography>
              </Box>

              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                <Typography variant="body2" color="textSecondary">Duration</Typography>
                <Typography variant="body2">
                  {monthsSubscribed} {monthsSubscribed === 1 ? 'month' : 'months'}
                </Typography>
              </Box>

              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                <Typography variant="body2" color="textSecondary">Next Billing</Typography>
                <Typography variant="body2">
                  {formatDate(subscriptionDetails?.next_billing_date)}
                </Typography>
              </Box>

              <Divider sx={{ my: 1.5 }} />

              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                <Typography variant="body2" color="textSecondary">Cost per Month</Typography>
                <Typography variant="body2" sx={{ fontWeight: "bold" }}>
                  ${currentPrice.toFixed(2)} {currency}
                </Typography>
              </Box>

              {activeCoupon && originalPrice !== currentPrice && (
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                  <Typography variant="body2" color="textSecondary">Original Price</Typography>
                  <Typography variant="body2" sx={{ textDecoration: 'line-through', color: 'text.secondary' }}>
                    ${originalPrice.toFixed(2)} {currency}
                  </Typography>
                </Box>
              )}
            </Box>

            {/* Active Coupon Display */}
            {activeCoupon && (
              <Box sx={{ mb: 2, p: 1.5, bgcolor: 'white', borderRadius: 1 }}>
                <Typography variant="body2" sx={{ fontWeight: "bold", color: 'success.dark' }}>
                  ✓ Active Coupon: {userFriendlyCoupon || activeCoupon.code}
                </Typography>
                {activeCoupon.percent_off && (
                  <Typography variant="body2" color="success.dark">
                    {activeCoupon.percent_off}% discount
                  </Typography>
                )}
                {activeCoupon.duration && (
                  <Typography variant="caption" color="success.dark" sx={{ display: 'block' }}>
                    Duration: {activeCoupon.duration}
                    {activeCoupon.duration_in_months ? ` (${activeCoupon.duration_in_months} months)` : ''}
                  </Typography>
                )}
              </Box>
            )}

            <Divider sx={{ my: 2 }} />

            {/* Coupon Input */}
            <Box sx={{ mb: 2 }}>
              <Typography variant="body2" sx={{ fontWeight: "bold", mb: 1 }}>
                Apply Coupon Code
              </Typography>
              <Box sx={{ display: 'flex', gap: 1 }}>
                <TextField
                  size="small"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  placeholder="ENTER CODE"
                  disabled={isApplyingCoupon}
                  sx={{ flex: 1 }}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      handleApplyCoupon();
                    }
                  }}
                />
                <Button
                  variant="contained"
                  onClick={handleApplyCoupon}
                  disabled={!couponCode.trim() || isApplyingCoupon}
                  size="small"
                >
                  {isApplyingCoupon ? <CircularProgress size={20} /> : 'Apply'}
                </Button>
              </Box>
              {couponError && (
                <Typography variant="caption" color="error" sx={{ mt: 0.5, display: 'block' }}>
                  {couponError}
                </Typography>
              )}
              {couponSuccess && (
                <Typography variant="caption" color="success.main" sx={{ mt: 0.5, display: 'block' }}>
                  ✓ Coupon applied successfully!
                </Typography>
              )}
            </Box>

            <Divider sx={{ my: 2 }} />

            {/* Cancel Subscription Button */}
            <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
              <Button
                color="error"
                variant="outlined"
                onClick={handleCancelClick}
                size="small"
                disabled={showCancelConfirm}
              >
                Cancel Subscription
              </Button>
            </Box>
          </Box>
        </Alert>
      )}

      {/* Cancel Confirmation - Separate Bug Below */}
      {showCancelConfirm && !cancelSuccess && (
        <Alert
          severity="warning"
          icon={<WarningIcon />}
          sx={{
            mt: 2,
            "& .MuiAlert-message": {
              width: "100%",
            },
          }}
        >
          <Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
              <Typography variant="h6" sx={{ fontWeight: "bold" }}>
                Cancel Subscription?
              </Typography>
              <IconButton
                size="small"
                onClick={handleCancelBack}
                disabled={isCancelling}
                sx={{ 
                  ml: 1,
                  mt: -0.5,
                  color: 'inherit',
                }}
              >
                <CloseIcon fontSize="small" />
              </IconButton>
            </Box>

            {activeCoupon ? (
              <>
                <Typography variant="body1" sx={{ mb: 1 }}>
                  You currently have an active coupon: <strong>{activeCoupon.code}</strong>
                  {activeCoupon.percent_off && ` (${activeCoupon.percent_off}% off)`}.
                </Typography>
                <Typography variant="body1" sx={{ mb: 1, fontWeight: 'bold' }}>
                  Cancelling will forfeit this discount.
                </Typography>
                <Typography variant="body2" sx={{ mb: 2 }}>
                  You'll lose access immediately and your discount will be lost.
                </Typography>
              </>
            ) : (
              <Typography variant="body1" sx={{ mb: 2 }}>
                Are you sure you want to cancel? You'll lose access to this subscription immediately.
              </Typography>
            )}

            {cancelError && (
              <Alert severity="error" sx={{ mb: 2 }}>
                <Typography variant="body2">{cancelError}</Typography>
              </Alert>
            )}

            <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end', mt: 2 }}>
              <Button
                color="inherit"
                variant="outlined"
                onClick={handleCancelBack}
                disabled={isCancelling}
                size="small"
                sx={{ fontWeight: "bold" }}
              >
                Keep Subscription
              </Button>
              <Button
                color="error"
                variant="contained"
                onClick={handleConfirmCancel}
                disabled={isCancelling}
                size="small"
                sx={{ fontWeight: "bold" }}
              >
                {isCancelling ? <CircularProgress size={20} color="inherit" /> : 'Yes, Cancel Anyway'}
              </Button>
            </Box>
          </Box>
        </Alert>
      )}

      {/* Cancelled Success View */}
      {cancelSuccess && (
        <Alert
          severity="success"
          icon={<CheckCircleIcon />}
          sx={{
            "& .MuiAlert-message": {
              width: "100%",
            },
          }}
        >
          <Typography variant="body1" sx={{ fontWeight: "bold" }}>
            Subscription Cancelled
          </Typography>
          <Typography variant="body2">
            Your subscription has been successfully cancelled.
          </Typography>
        </Alert>
      )}
    </Box>
  );
}

export default SubscriptionBug;
