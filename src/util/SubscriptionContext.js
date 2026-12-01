// util/SubscriptionContext.js
import React, { createContext, useContext, useState } from 'react';

const SubscriptionContext = createContext();

export function SubscriptionProvider({ children }) {
  const [openBug, setOpenBug] = useState({ subscriptionId: null, bugType: null });
  
  const openBugForSubscription = (subscriptionId, bugType) => {
    console.log("SubscriptionContext: Opening bug", bugType, "for subscription", subscriptionId);
    setOpenBug({ subscriptionId, bugType });
  };
  
  const closeBug = () => {
    console.log("SubscriptionContext: Closing bug");
    setOpenBug({ subscriptionId: null, bugType: null });
  };
  
  const isBugOpen = (subscriptionId, bugType) => {
    return openBug.subscriptionId === subscriptionId && openBug.bugType === bugType;
  };
  
  return (
    <SubscriptionContext.Provider value={{ openBug, openBugForSubscription, closeBug, isBugOpen }}>
      {children}
    </SubscriptionContext.Provider>
  );
}

export function useSubscriptionContext() {
  const context = useContext(SubscriptionContext);
  if (!context) {
    throw new Error('useSubscriptionContext must be used within SubscriptionProvider');
  }
  return context;
}
