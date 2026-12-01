import React, { createContext, useContext, useState, useCallback, useEffect, useRef, useMemo } from 'react';

const LiveDataContext = createContext();

export const LiveDataProvider = ({ children }) => {
  // Store live data state per subscription ID
  const [subscriptionsState, setSubscriptionsState] = useState({});
  
  // Track tab visibility for pausing all live data
  const [isTabVisible, setIsTabVisible] = useState(true);
  
  const [isFetchingAllowed, setIsFetchingAllowed] = useState(true);

  // Use a ref to avoid dependency issues
  const subscriptionsStateRef = useRef(subscriptionsState);
  
  useEffect(() => {
    subscriptionsStateRef.current = subscriptionsState;
  }, [subscriptionsState]);
  
  // Get state for a specific subscription - NO dependencies on subscriptionsState
  const getSubscriptionState = useCallback((subscriptionId) => {
    if (!subscriptionId) {
      return {
        enabled: false,
        interval: 'off'
      };
    }
    
    return subscriptionsStateRef.current[subscriptionId] || {
      enabled: false,
      interval: 'off'
    };
  }, []); // Empty dependencies!
  
  // Set live data state for a specific subscription
  const setLiveDataState = useCallback((subscriptionId, interval) => {
    if (!subscriptionId) {
      console.warn('LiveDataContext: setLiveDataState called without subscriptionId');
      return;
    }
    
    console.log('LiveDataContext: Setting state for subscription', subscriptionId, interval);
    
    setSubscriptionsState(prev => ({
      ...prev,
      [subscriptionId]: {
        enabled: interval !== 'off' && interval !== '0' && interval !== '',
        interval: interval
      }
    }));
  }, []);

  const setTabVisibility = useCallback((isVisible) => {
    console.log("LiveDataContext: Tab visibility changed to", isVisible);
    setIsTabVisible(isVisible);
    setIsFetchingAllowed(isVisible);
  }, []);
  


  const disableFetching = useCallback(() => {
    console.log("LiveDataContext: Fetching disabled (timeout)");
    setIsFetchingAllowed(false);
  }, []);
  
  const enableFetching = useCallback(() => {
    console.log("LiveDataContext: Fetching enabled");
    setIsFetchingAllowed(true);
  }, []);
  /*
  // Handle tab visibility changes
  useEffect(() => {
    const handleVisibilityChange = () => {
      setIsTabVisible(!document.hidden);
      console.log('LiveDataContext: Tab visibility changed:', !document.hidden);
    };
    
    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);
  */

  // Handle tab visibility changes
  useEffect(() => {
    const handleVisibilityChange = () => {
      const isVisible = !document.hidden;
      setIsTabVisible(isVisible);
      setIsFetchingAllowed(isVisible);
      console.log('LiveDataContext: Tab visibility changed:', isVisible);
    };
    
    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);
/*
  const value = {
    getSubscriptionState,
    setLiveDataState,
    subscriptionsState,
    isTabVisible,
    isFetchingEnabled: isTabVisible,
  };
*/

  const value = {
    getSubscriptionState,
    setLiveDataState,
setTabVisibility,
    subscriptionsState,
    isTabVisible,
    isFetchingAllowed,
    isFetchingEnabled: isFetchingAllowed, // For backward compatibility
    disableFetching,
    enableFetching,
  };
  
  return (
    <LiveDataContext.Provider value={value}>
      {children}
    </LiveDataContext.Provider>
  );
};
/*
export const useLiveData = (subscriptionId) => {
  const context = useContext(LiveDataContext);
  if (!context) {
    throw new Error('useLiveData must be used within a LiveDataProvider');
  }
  
  const state = context.getSubscriptionState(subscriptionId);
  
  return {
    liveDataEnabled: state.enabled,
    liveDataInterval: state.interval,
    setLiveDataState: (interval) => context.setLiveDataState(subscriptionId, interval),
    isFetchingEnabled: context.isFetchingEnabled,
    isTabVisible: context.isTabVisible,
  };
};
*/

export const useLiveData = (subscriptionId) => {
  const context = useContext(LiveDataContext);
  if (!context) {
    throw new Error('useLiveData must be used within a LiveDataProvider');
  }
  
  const state = context.getSubscriptionState(subscriptionId);
  /*
  // Memoize the return value so it doesn't change unless state actually changes
  return useMemo(() => ({
    liveDataEnabled: state.enabled,
    liveDataInterval: state.interval,
    setLiveDataState: (interval) => context.setLiveDataState(subscriptionId, interval),
    isFetchingEnabled: context.isFetchingEnabled,
    isFetchingAllowed: state.enabled && context.isTabVisible, // ← Add this
    isTabVisible: context.isTabVisible,
  }), [state.enabled, state.interval, subscriptionId, context.setLiveDataState, context.isFetchingEnabled, context.isTabVisible]);
*/

  // Memoize the return value so it doesn't change unless state actually changes
  return useMemo(() => ({
    liveDataEnabled: state.enabled,
    liveDataInterval: state.interval,

    setLiveDataState: (interval) => context.setLiveDataState(subscriptionId, interval),
setTabVisibility: (x)=>context.setTabVisibility(x),
    isFetchingEnabled: context.isFetchingEnabled,
    isFetchingAllowed: state.enabled && context.isFetchingAllowed, // ← Use context.isFetchingAllowed
    isTabVisible: context.isTabVisible,
    disableFetching: context.disableFetching,
    enableFetching: context.enableFetching,
  }), [
    state.enabled, 
    state.interval, 
    subscriptionId, 
    context.setLiveDataState, 
context.setTabVisibility,
    context.isFetchingEnabled, 
    context.isFetchingAllowed, // ← Add to dependencies
    context.isTabVisible,
    context.disableFetching,
    context.enableFetching,
  ]);


};
