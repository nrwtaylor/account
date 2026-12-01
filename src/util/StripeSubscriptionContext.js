import React, { createContext, useContext, useEffect, useState } from "react";
import { useAuth } from "util/auth";
import { useUserSubscriptions } from "./functions";

const StripeSubscriptionsContext = createContext();

export const useStripeSubscriptions = () =>
  useContext(StripeSubscriptionsContext);

export const StripeSubscriptionsProvider = ({ children }) => {
  const { user } = useAuth();
  const {
    userSubscriptions,
    loading: subsLoading,
    error,
  } = useUserSubscriptions(user?.id);

  const isLoading = subsLoading;
  console.log("user subscriptions", userSubscriptions);

  if (error) {
    console.error("Failed to fetch subscriptions:", error);
    return <div>Could not get subscriptions from Stackr. Check your internet connection.</div>;
  }

  return (
    <StripeSubscriptionsContext.Provider
      value={{ subscriptions: userSubscriptions, loading: isLoading, error }}
    >
      {children}
    </StripeSubscriptionsContext.Provider>
  );
};
