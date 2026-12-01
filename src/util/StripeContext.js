import React, { createContext, useContext, useEffect, useState } from "react";
import { useAuth } from "util/auth";
import { useStripeData } from "./functions";
import StripeErrorDisplay from "./../components/StripeErrorDisplay";

const StripeContext = createContext();

export const useStripe = () => useContext(StripeContext);

export const StripeProvider = ({ children }) => {
  const { user } = useAuth();
  const { userSubscriptions, userInvites, products, loading, error, refetch,
    cancelSubscription,  // Add this
    updateSubscriptionMetadata,  // Add this too while you're at it
    fetchSubscriptionDetails,  // And this
    applySubscriptionCoupon,  // And this
 } = useStripeData();

  const handleRetry = () => {
    // If your useStripeData hook has a refetch function, call it
    // Otherwise, you could reload the page as a fallback
    if (refetch) {
      refetch();
    } else {
      window.location.reload();
    }
  };

  if (error) {
    console.error("StripeContext Failed to fetch subscriptions:", error);
    return <StripeErrorDisplay error={error} onRetry={handleRetry} />;
  }

  return (
    <StripeContext.Provider
      value={{ userSubscriptions, userInvites, products, loading, error,
refetch,
    cancelSubscription,
    updateSubscriptionMetadata,
    fetchSubscriptionDetails,
    applySubscriptionCoupon
 }}
    >
      {children}
    </StripeContext.Provider>
  );
};
