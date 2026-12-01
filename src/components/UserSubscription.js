import React from "react";
import { useState, useEffect, useRef } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  Typography,
  Button,
  Box,
  Grid,
  Switch,
  FormControlLabel,
  CircularProgress,
} from "@mui/material";
import { useStripeData } from "util/functions";
import { useStripe } from "util/StripeContext";

import { useItem } from "util/db";
import { useSubscriber } from "util/SubscriberContext";
import { useSubscriptionContext } from "util/SubscriptionContext";

import { useThings } from "util/ThingsContext";
import { useMessages } from "util/MessagesContext";

import Link from "next/link";
import ThingCard from "./ThingCard";
import LiveDataBug from "./LiveDataBug";
import { useLiveData } from "../util/LiveDataContext";
import EmailNotificationsBug from "./EmailNotificationsBug";
import SubscriptionRender from "./SubscriptionRender";
import SubscriptionBug from "./SubscriptionBug";

const DEBUG_SHOW_TOGGLE = process.env.NEXT_PUBLIC_VISUAL_DEBUG === "true";

function UserSubscription({
  itemId = null,
  userSubscription,
  signals = [],
  product = null,
  agentInput,
}) {
  //  const { updateSubscriptionMetadata, cancelSubscription } = useStripeData();
  //const { updateSubscriptionMetadata, cancelSubscription, fetchSubscriptionDetails, applySubscriptionCoupon } = useStripeData();

  //const { updateSubscriptionMetadata, cancelSubscription, fetchSubscriptionDetails, applySubscriptionCoupon } = useStripeData();
  const {
    updateSubscriptionMetadata,
    cancelSubscription,
    fetchSubscriptionDetails,
    applySubscriptionCoupon,
  } = useStripe();

  const [debugMode, setDebugMode] = useState(false);

  const { openBugForSubscription, closeBug, isBugOpen } =
    useSubscriptionContext();

  const { setToken } = useSubscriber(); // Get both token and setToken

  const [isTabVisible, setIsTabVisible] = useState(true); // Track tab visibility

  const [liveDataError, setLiveDataError] = useState(false);
  const [emailError, setEmailError] = useState(false);

  const thingsContext = useThings(userSubscription?.itemId);
  const { loading: thingsLoading, filteredThings } = thingsContext;

  // Watch for things to finish loading, then refetch messages

  const { liveDataEnabled, setLiveDataState } = useLiveData(
    userSubscription.subscriptionId
  );

  const itemData = {
    id: userSubscription?.itemId,
    name: userSubscription?.name ?? "",
    token: userSubscription?.token,
    agentInput: agentInput,
  };

  const customerData = { token: userSubscription?.subscriberToken };

  useEffect(() => {
    if (userSubscription?.subscriberToken) {
      setToken(userSubscription.subscriberToken);
    }
  }, [userSubscription?.subscriberToken, setToken]);

  // Determine initial state from prop: default to false if not explicitly set to "true"
  const getEmailStateFromProp = () => {
    const emailValue = userSubscription?.variables?.receiveEmails;
    return emailValue === "true" ? true : false;
  };

  // Determine live data state: if it's a valid interval string (not "off", "0", or empty), it's ON
  const getLiveDataStateFromProp = () => {
    const liveDataValue = userSubscription?.variables?.liveData;
    return (
      liveDataValue &&
      liveDataValue !== "off" &&
      liveDataValue !== "0" &&
      liveDataValue !== ""
    );
  };

  // Get the actual interval value (defaults to "10s" when enabled)
  const getLiveDataIntervalFromProp = () => {
    const liveDataValue = userSubscription?.variables?.liveData;
    if (
      liveDataValue &&
      liveDataValue !== "off" &&
      liveDataValue !== "0" &&
      liveDataValue !== ""
    ) {
      return liveDataValue;
    }
    return "off";
  };

  const [receiveEmails, setReceiveEmails] = useState(getEmailStateFromProp());
  //  const [liveDataEnabled, setLiveDataEnabled] = useState(getLiveDataStateFromProp());
  const [liveDataInterval, setLiveDataInterval] = useState(
    getLiveDataIntervalFromProp()
  );
  const [isUpdatingEmail, setIsUpdatingEmail] = useState(false);
  const [isUpdatingLiveData, setIsUpdatingLiveData] = useState(false);

  // Update state when userSubscription prop changes
  useEffect(() => {
    if (userSubscription?.variables) {
      console.log(
        "UserSubscription variables from prop:",
        userSubscription.variables
      );
      setReceiveEmails(getEmailStateFromProp());
      //    setLiveDataEnabled(getLiveDataStateFromProp());
      setLiveDataInterval(getLiveDataIntervalFromProp());
    }
  }, [
    userSubscription?.variables?.receiveEmails,
    userSubscription?.subscriptionId,
  ]);

  // After the existing useEffect that updates from props, ADD:
  useEffect(() => {
    if (userSubscription?.variables?.liveData) {
      const liveDataValue = userSubscription.variables.liveData;
      console.log(
        "UserSubscription: Syncing liveData to context:",
        liveDataValue
      );
      setLiveDataState(liveDataValue);
    }
  }, [userSubscription?.variables?.liveData]);

  // Handler for tab visibility changes (pause/resume live data)
  const handleTabVisibilityChange = (isVisible) => {
    console.log("UserSubscription tab visibility changed:", isVisible);
    setIsTabVisible(isVisible);
  };

  // Update handlers:
  const handleSubscriptionButtonClick = () => {
    console.log("UserSubscription: Toggle subscription bug");
    if (isBugOpen(userSubscription.subscriptionId, "subscription")) {
      closeBug();
    } else {
      openBugForSubscription(userSubscription.subscriptionId, "subscription");
    }
  };

  const handleCloseSubscription = () => {
    console.log("UserSubscription: Closing subscription bug");
    closeBug();
  };

  const handleEmailToggleChange = async (event) => {
    console.log("UserSubscription handleEmailToggleChange");
    const newValue = event.target.checked;

    if (newValue) {
      console.log("UserSubscription: Opening email bug");
      openBugForSubscription(userSubscription.subscriptionId, "email");
    } else {
      // Disable immediately
      setReceiveEmails(false);
      setIsUpdatingEmail(true);

      try {
        await updateSubscriptionMetadata(userSubscription.subscriptionId, {
          receive_emails: "false",
        });
        console.log("UserSubscription Email disabled immediately");
      } catch (error) {
        console.error("UserSubscription Error updating email:", error);
        setEmailError(true);
        setReceiveEmails(getEmailStateFromProp());
        setTimeout(() => setEmailError(false), 10000);
      } finally {
        setIsUpdatingEmail(false);
      }
    }
  };

  const handleCancelEmail = () => {
    console.log("UserSubscription handleCancelEmail");
    closeBug();
  };

  const handleConfirmEmail = async () => {
    console.log("UserSubscription handleConfirmEmail");

    setReceiveEmails(true);
    setIsUpdatingEmail(true);

    try {
      await updateSubscriptionMetadata(userSubscription.subscriptionId, {
        receive_emails: "true",
      });
      console.log("UserSubscription Email enabled after confirmation");
      closeBug();
    } catch (error) {
      console.error("UserSubscription Error enabling email:", error);
      setEmailError(true);
      setReceiveEmails(false);
      closeBug();
      setTimeout(() => setEmailError(false), 10000);
    } finally {
      setIsUpdatingEmail(false);
    }
  };

  const handleLiveDataToggleChange = async (event) => {
    console.log("UserSubscription handleLiveDataToggleChange");
    const newValue = event.target.checked;

    if (newValue) {
      console.log("UserSubscription: Opening live data bug");
      openBugForSubscription(userSubscription.subscriptionId, "livedata");
    } else {
      // Disable immediately
      const newInterval = "off";
      setLiveDataState(newInterval);
      setIsUpdatingLiveData(true);

      try {
        await updateSubscriptionMetadata(userSubscription.subscriptionId, {
          live_data: newInterval,
        });
        console.log("UserSubscription Live data disabled immediately");
      } catch (error) {
        console.error("UserSubscription Error updating live data:", error);
        setLiveDataError(true);
        setLiveDataState(getLiveDataIntervalFromProp());
        setTimeout(() => setLiveDataError(false), 10000);
      } finally {
        setIsUpdatingLiveData(false);
      }
    }
  };

  const handleCancelLiveData = () => {
    console.log("UserSubscription handleCancelLiveData");
    closeBug();
  };

  const handleConfirmLiveData = async () => {
    console.log("UserSubscription handleConfirmLiveData");

    const newInterval = "30s";
    setLiveDataState(newInterval);
    setIsUpdatingLiveData(true);

    try {
      await updateSubscriptionMetadata(userSubscription.subscriptionId, {
        live_data: newInterval,
      });
      console.log("UserSubscription Live data enabled after confirmation");
      closeBug();
    } catch (error) {
      console.error("UserSubscription Error enabling live data:", error);
      setLiveDataState("off");
      closeBug();
      setLiveDataError(true);
      setTimeout(() => setLiveDataError(false), 10000);
    } finally {
      setIsUpdatingLiveData(false);
    }
  };

  const handleDisableLiveData = async () => {
    console.log("UserSubscription handleDisableLiveData");

    setLiveDataState("off");
    setIsUpdatingLiveData(true);

    try {
      await updateSubscriptionMetadata(userSubscription.subscriptionId, {
        live_data: "off",
      });
      console.log("UserSubscription Live data disabled by LiveDataBug");
    } catch (error) {
      console.error("UserSubscription Error disabling live data:", error);
      setLiveDataState("30s");
      setLiveDataError(true);
      setTimeout(() => setLiveDataError(false), 10000);
    } finally {
      setIsUpdatingLiveData(false);
    }
  };

  // Update handlers to use setOpenBug
  const handleCancelSubscription = async (subscriptionId) => {
    console.log("UserSubscription: Cancelling subscription", subscriptionId);

    try {
      await cancelSubscription(subscriptionId);
      console.log("UserSubscription: Subscription cancelled successfully");
      // The subscription will be removed from the list automatically by useStripeData
    } catch (error) {
      console.error("UserSubscription: Error cancelling subscription", error);
      throw error; // Let SubscriptionBug handle the error display
    }
  };

  if (!itemData || !userSubscription) return <>LOADING</>;
  if (itemData?.id == null) {
    return <></>;
  }


return (
    <Card elevation={0} sx={{ border: "1px solid #ffffff" }}>
      {false && (
        <>
          UserSubscription product
          <pre>{JSON.stringify(product, null, 2)}</pre>
          UserSubscription customerData
          <pre>{JSON.stringify(customerData, null, 2)}</pre>
        </>
      )}

      <CardHeader
        title={
          <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
            {agentInput?.showTitlePill && (
              <Box
                component={Link}
                href={`/${
                  itemData?.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") +
                  "-" +
                  itemData?.id.substring(0, 4).toLowerCase()
                }`}
                sx={{
                  display: 'inline-block',
                  padding: '6px 14px',
                  marginLeft: '-14px',
                  borderRadius: '10px',
                  border: '1.5px solid #1a6fa8',
                  color: '#1a5f8a !important',
                  textDecoration: 'none !important',
                  lineHeight: 1.3,
                  background: 'transparent',
                  transition: 'background 0.18s ease, color 0.18s ease, box-shadow 0.18s ease',
                  '&:hover': {
                    background: '#1a6fa8',
                    color: 'white !important',
                    boxShadow: '0 2px 10px rgba(26, 111, 168, 0.3)',
                    textDecoration: 'none !important',
                  },
                }}
              >
                {itemData?.name}
              </Box>
            )}
            <Box sx={{ display: "flex", alignItems: "center", gap: { xs: 0.5, sm: 2 } }}>
              {DEBUG_SHOW_TOGGLE && (
                <FormControlLabel
                  control={
                    <Switch
                      checked={debugMode}
                      onChange={(e) => setDebugMode(e.target.checked)}
                      color="warning"
                    />
                  }
                  label="Debug"
                />
              )}
              <FormControlLabel
                sx={{ mr: { xs: 0, sm: 1 } }}
                control={
                  <Switch
                    checked={receiveEmails}
                    onChange={handleEmailToggleChange}
                    disabled={isUpdatingEmail}
                    color="primary"
                  />
                }
                label={
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                    <Box sx={{ display: { xs: "none", sm: "block" } }}>
                      {receiveEmails ? "Emails On" : "Emails Off"}
                    </Box>
                    <Box sx={{ display: { xs: "block", sm: "none" } }}>
                      Email
                    </Box>
                    {isUpdatingEmail && <CircularProgress size={16} />}
                  </Box>
                }
              />
              <FormControlLabel
                sx={{ mr: { xs: 0, sm: 1 } }}
                control={
                  <Switch
                    checked={liveDataEnabled}
                    onChange={handleLiveDataToggleChange}
                    disabled={isUpdatingLiveData}
                    color="primary"
                  />
                }
                label={
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                    <Box sx={{ display: { xs: "none", sm: "block" } }}>
                      {liveDataEnabled ? "Live Data On" : "Live Data Off"}
                    </Box>
                    <Box sx={{ display: { xs: "block", sm: "none" } }}>
                      Live
                    </Box>
                    {isUpdatingLiveData && <CircularProgress size={16} />}
                  </Box>
                }
              />
              {userSubscription.subscriptionStatus == "Active" && (
                <Button
                  variant="contained"
                  color="primary"
                  onClick={handleSubscriptionButtonClick}
                  sx={{
                    display: { xs: "none", sm: "block" },
                    backgroundColor: "#d0d0d0",
                    color: "#666",
                    "&:hover": {
                      backgroundColor: "#b0b0b0",
                    },
                  }}
                >
                  SUBSCRIBED
                </Button>
              )}
            </Box>
          </Box>
        }
        sx={{
          "& .MuiCardHeader-content": { textAlign: "left", width: "100%" },
          "& .MuiCardHeader-action": { display: "none" },
        }}
      />

      <EmailNotificationsBug
        pendingEnable={isBugOpen(userSubscription.subscriptionId, "email")}
        onConfirmEmail={handleConfirmEmail}
        onCancelEmail={handleCancelEmail}
        showError={emailError}
      />

      <LiveDataBug
        pendingEnable={isBugOpen(userSubscription.subscriptionId, "livedata")}
        onConfirmLiveData={handleConfirmLiveData}
        onCancelLiveData={handleCancelLiveData}
        onDisableLiveData={handleDisableLiveData}
        inactivityTimeout={5 * 60 * 1000}
        autoDisableTimeout={30 * 1000}
        showError={liveDataError}
        userSubscription={userSubscription}
      />

      <SubscriptionBug
        pendingView={isBugOpen(userSubscription.subscriptionId, "subscription")}
        onClose={handleCloseSubscription}
        userSubscription={userSubscription}
        product={product}
        onCancelSubscription={handleCancelSubscription}
        fetchSubscriptionDetails={fetchSubscriptionDetails}
        applySubscriptionCoupon={applySubscriptionCoupon}
      />

      <CardContent sx={{ paddingTop: "0px", px: { xs: 0.3, sm: 2 } }}>
        <SubscriptionRender
          token={itemData?.token}
          signal={itemData}
          liveDataInterval={liveDataInterval}
          isTabVisible={isTabVisible}
          hasMoreThanOne={false}
          userSubscription={userSubscription}
          agentInput={agentInput}
          customerData={customerData}
          product={product}
          debugMode={debugMode}
        />
      </CardContent>
    </Card>
  );

}

export default UserSubscription;
