import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { getThings } from 'stack-js/src/util/database';
import { readToken } from "stack-js/src/util/token";
import { useSubscriber } from "./SubscriberContext";

// Configuration constants
const ENABLE_THINGS_DEV = true;
const ALERTS_HORIZON_DAYS = 2;
const FORECASTS_PAGE_SIZE = 100;
const ALERTS_PAGE_SIZE = 100;
const POLL_INTERVAL_MS = 60 * 1000; // 1 minute
const ENABLE_ALERTS_FETCH = true; // 👈 add this
const MAX_ALERTS = 100; // 👈 cap
const ENABLE_ALERTS_CAP = false; // set to true to enforce MAX_ALERTS limit

export const ThingsContext = createContext();

export const useThings = (signalId) => {
  const context = useContext(ThingsContext);
  if (!context) {
    throw new Error('useThings must be used within a ThingsProvider');
  }

  const { signalsState, getSignalContext } = context;

  // Initialize in useEffect
  useEffect(() => {
    if (signalId && !signalsState[signalId]) {
      const signalContext = getSignalContext(signalId);
      if (signalContext.initializeSignal) {
        signalContext.initializeSignal();
      }
    }
  }, [signalId]);

  return getSignalContext(signalId);
};

export const ThingsProvider = ({ children }) => {
  // Store all signals' things state in a map keyed by signal ID
  const [signalsState, setSignalsState] = useState({});

  // All things for the subscriber (alerts + forecasts)
  const [allThings, setAllThings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const { token: subscriberToken } = useSubscriber();
  const apiPrefix = "https://stackr.ca/api/browndog/";

  // Fetch ALL forecasts with pagination (recursive)
  const fetchAllForecasts = useCallback(async () => {
    if (!subscriberToken || !ENABLE_THINGS_DEV) {
      return [];
    }

    let allForecasts = [];
    let skip = 0;
    let hasMore = true;

    try {
      while (hasMore) {
        console.log(`ThingsContext: Fetching forecasts (skip: ${skip})`);

        const response = await getThings(
          apiPrefix,
          {
            subject: "*", 
            agentInput: { 
              limit: FORECASTS_PAGE_SIZE, 
              skip: skip,
              mustExist: ["variables.forecast"] 
            } 
          },
          subscriberToken
        );

        const forecasts = response?.things || [];
        
        if (forecasts.length > 0) {
          allForecasts = [...allForecasts, ...forecasts];
          console.log(`ThingsContext: Fetched ${forecasts.length} forecasts, total: ${allForecasts.length}`);
        }
        
        // If we got fewer than the page size, we've reached the end
        if (forecasts.length < FORECASTS_PAGE_SIZE) {
          hasMore = false;
          console.log(`ThingsContext: All forecasts loaded (${allForecasts.length} total)`);
        } else {
          skip += FORECASTS_PAGE_SIZE;
        }
      }
      
      return allForecasts;
    } catch (err) {
      console.error('ThingsContext: Error fetching forecasts', err);
      return allForecasts; // Return what we have so far
    }
  }, [subscriberToken, apiPrefix]);

  // Fetch alerts within the time horizon using paged fetching
  const fetchAllAlerts = useCallback(async () => {

  if (!subscriberToken || !ENABLE_THINGS_DEV || !ENABLE_ALERTS_FETCH) {
    return [];
  }

    // Calculate the cutoff date (7 days ago)
    const horizonDate = new Date();
    horizonDate.setDate(horizonDate.getDate() - ALERTS_HORIZON_DAYS);
    const horizonTime = horizonDate.getTime();

    let allAlerts = [];
    let skip = 0;
    let shouldContinue = true;

    try {
      while (shouldContinue) {

      // Hard cap
/*
      if (allAlerts.length >= MAX_ALERTS) {
        console.log(`ThingsContext: Hit MAX_ALERTS cap of ${MAX_ALERTS}, stopping`);
        break;
      }
*/
  if (ENABLE_ALERTS_CAP && allAlerts.length >= MAX_ALERTS) {
    console.log(`ThingsContext: Hit MAX_ALERTS cap of ${MAX_ALERTS}`);
    break;
  }


        console.log(`ThingsContext: Fetching alerts (skip: ${skip})`);
        const response = await getThings(
          apiPrefix,
          { 
            subject: "*", 
            agentInput: { 
              limit: ALERTS_PAGE_SIZE,
              skip: skip,
              mustExist: ["variables.alert"]
            } 
          },
          subscriberToken
        );

        const alerts = response?.things || [];
        
console.log(`ThingsContext: searchType: ${response?.thingReport?.searchType}, page returned ${alerts.length} alerts, skip: ${skip}`);
//console.log("ThingsContext merp");
        if (alerts.length === 0) {
          // No more alerts to fetch
          shouldContinue = false;
          console.log(`ThingsContext: No more alerts found`);
          break;
        }

        // Check each alert's createdAt against the horizon
        for (const alert of alerts) {
          const alertTime = new Date(alert.createdAt).getTime();
          
          if (alertTime >= horizonTime) {
            // Alert is within the horizon, keep it
            allAlerts.push(alert);
          } else {
            // Alert is older than horizon, stop fetching
            shouldContinue = false;
            console.log(`ThingsContext: Reached alert older than ${ALERTS_HORIZON_DAYS} days, stopping`);
            break;
          }
        }

        console.log(`ThingsContext: Processed ${alerts.length} alerts, kept ${allAlerts.length} total within horizon`);

        // If we got fewer than the page size, we've reached the end
        if (alerts.length < ALERTS_PAGE_SIZE) {
          shouldContinue = false;
          console.log(`ThingsContext: Reached end of alerts`);
        } else if (shouldContinue) {
          skip += ALERTS_PAGE_SIZE;
        }
      }
      
      console.log(`ThingsContext: All alerts loaded (${allAlerts.length} total from last ${ALERTS_HORIZON_DAYS} days)`);
      return allAlerts;
    } catch (err) {
      console.error('ThingsContext: Error fetching alerts', err);
      return allAlerts; // Return what we have so far
    }
  }, [subscriberToken, apiPrefix]);

const isFetchingRef = useRef(false);

const derpfetchThingsForSubscriber = useCallback(async () => {
  if (!subscriberToken || !ENABLE_THINGS_DEV) return;
  if (isFetchingRef.current) {
    console.log('ThingsContext: Fetch already in progress, skipping');
    return;
  }

  isFetchingRef.current = true;
  setLoading(true);
  setError(null);

  try {
    const [alerts, allForecasts] = await Promise.all([
      fetchAllAlerts(),
      fetchAllForecasts()
    ]);

    const combinedThings = [...alerts, ...allForecasts];
    setAllThings(combinedThings);
    
    console.log('ThingsContext: Fetch complete', {
      alerts: alerts.length,
      forecasts: allForecasts.length,
      total: combinedThings.length
    });
  } catch (err) {
    console.error('ThingsContext: Error fetching things', err);
    setError(err);
  } finally {
    isFetchingRef.current = false;
    setLoading(false);
  }
}, [subscriberToken, fetchAllAlerts, fetchAllForecasts]);

  // Combined fetch for subscriber - loads ALL forecasts and recent alerts
  const fetchThingsForSubscriber = useCallback(async () => {
    if (!subscriberToken || !ENABLE_THINGS_DEV) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const tokenObj = readToken(subscriberToken);
      const subscriberId = tokenObj?.id;

      // Fetch both alerts and ALL forecasts in parallel
      const [alerts, allForecasts] = await Promise.all([
        fetchAllAlerts(),
        fetchAllForecasts()
      ]);

      // Combine them
      const combinedThings = [...alerts, ...allForecasts];
      
      setAllThings(combinedThings);
      
      console.log('ThingsContext: Fetch complete for subscriber', subscriberId, {
        alerts: alerts.length,
        forecasts: allForecasts.length,
        total: combinedThings.length
      });
    } catch (err) {
      console.error('ThingsContext: Error fetching things', err);
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [subscriberToken, fetchAllAlerts, fetchAllForecasts]);

  // Initial fetch and polling setup
  useEffect(() => {
    if (!ENABLE_THINGS_DEV || !subscriberToken) {
      return;
    }

    // Initial fetch
    fetchThingsForSubscriber();

    // Set up polling every minute
    console.log('ThingsContext: Setting up polling every 1 minute');
    const intervalId = setInterval(() => {
      console.log('ThingsContext: Polling for updates');
      fetchThingsForSubscriber();
    }, POLL_INTERVAL_MS);

    // Cleanup on unmount
    return () => {
      console.log('ThingsContext: Cleaning up polling interval');
      clearInterval(intervalId);
    };
  }, [subscriberToken, fetchThingsForSubscriber]);

  // Initialize state for a new signal
  const initializeSignal = useCallback((signalId) => {
    setSignalsState(prev => {
      // Check inside the updater function
      if (prev[signalId]) {
        return prev; // Already exists, no change
      }
      
      return {
        ...prev,
        [signalId]: {
          things: [],
          filteredThings: [],
        }
      };
    });
  }, []);

  // Update state for a specific signal
  const updateSignalState = useCallback((signalId, updates) => {
    setSignalsState(prev => ({
      ...prev,
      [signalId]: {
        ...prev[signalId],
        ...updates
      }
    }));
  }, []);

  // Filter things for a specific signal
  const getThingsForSignal = useCallback((signalId) => {
    if (!signalId || !allThings || allThings.length === 0) {
      return [];
    }

    console.debug("ThingsContext getThingsForSignal allThings", allThings);

    const signalThings = allThings.filter(thing => 
      thing?.variables?.signal?.signalId && 
      thing?.variables?.signal?.signalId.includes(signalId)
    );

    console.debug("ThingsContext signalThings", signalThings);
    console.debug("ThingsContext allThings signal", allThings.map(thing=> thing?.variables?.signal));

    console.debug('ThingsContext: Filtered things for signal', {
      signalId,
      totalThings: allThings.length,
      signalThings: signalThings.length
    });

    console.log("ThingsContext signalThings", signalThings);

    return signalThings;
  }, [allThings]);

  // Update filtered things when allThings changes
  useEffect(() => {
    Object.keys(signalsState).forEach(signalId => {
      const filteredThings = getThingsForSignal(signalId);
      
      // Get existing filteredThings for this signal
      const existingFiltered = signalsState[signalId]?.filteredThings || [];
      
      // Deduplicate by UUID - keep latest version
      const thingsMap = new Map();
      
      // Add existing things first
      existingFiltered.forEach(thing => {
        if (thing.uuid) {
          thingsMap.set(thing.uuid, thing);
        }
      });
      
      // Add/update with new filtered things (overwrites if UUID matches)
      filteredThings.forEach(thing => {
        if (thing.uuid) {
          const existing = thingsMap.get(thing.uuid);
          // Keep the latest version based on createdAt
          if (!existing || new Date(thing.createdAt) >= new Date(existing.createdAt)) {
            thingsMap.set(thing.uuid, thing);
          }
        }
      });
      
      const deduplicatedThings = Array.from(thingsMap.values());
      
      updateSignalState(signalId, { 
        things: allThings,
        filteredThings: deduplicatedThings
      });
    });
  }, [allThings]);

  // Get context for a specific signal
  const getSignalContext = useCallback((signalId) => {
    if (!signalId) {
      return {
        things: [],
        filteredThings: [],
        loading,
        error,
        refetch: fetchThingsForSubscriber,
        initializeSignal: () => {},
      };
    }

    const state = signalsState[signalId] || {
      things: allThings,
      filteredThings: [],
    };

    // Get filtered things for this signal
    const filteredThings = getThingsForSignal(signalId);

    return {
      things: allThings,
      filteredThings,
      loading,
      error,
      refetch: fetchThingsForSubscriber,
      initializeSignal: () => initializeSignal(signalId),
    };
  }, [
    signalsState, 
    allThings, 
    loading, 
    error, 
    fetchThingsForSubscriber,
    initializeSignal,
    getThingsForSignal
  ]);

  const value = {
    getSignalContext,
    signalsState,
    allThings,
    loading,
    error,
    refetch: fetchThingsForSubscriber,
  };

  return (
    <ThingsContext.Provider value={value}>
      {children}
    </ThingsContext.Provider>
  );
};

/**
 * Helper function to format things as messages
 * This transforms thing objects into a format compatible with MessagesContext
 * 
 * @param {Array} things - Array of thing objects
 * @returns {Array} - Array of formatted message objects
 */
export const formatThingsAsMessages = (things) => {
  if (!Array.isArray(things) || things.length === 0) {
    return [];
  }

  return things.map((thing) => {
    let key;

    if (thing?.variables?.email) { key = "alert"; }
    if (thing?.variables?.forecast) { key = "forecast"; }

    return {
      items: [],
      uuid: thing?.uuid,
      key: key,
      subject: thing?.variables?.email?.subject || thing?.subject,
      text: thing?.variables?.email?.subject || thing?.subject,
      createdAt: thing?.createdAt,
      at: thing?.variables?.email?.sentAt || thing?.variables?.dateline?.dateline,
      datelineAt: thing?.variables?.email?.sentAt || thing?.variables?.dateline?.dateline,
      eventAt: thing?.variables?.email?.sentAt || thing?.variables?.dateline?.dateline,
      hydratedAt: thing?.variables?.email?.sentAt || thing?.variables?.dateline?.dateline,
      lastReadAt: thing?.variables?.email?.sentAt || thing?.variables?.forecast?.forecastedAt,
      firstReadAt: thing?.variables?.email?.sentAt || thing?.variables?.forecast?.forecastedAt,
      isAlert: thing?.variables?.email ? true : false,
      isForecast: thing?.variables?.forecast ? true : false,
      signalId: thing?.variables?.email?.signalId || thing?.variables?.signal?.signalId,
      thingData: thing,
    };
  });
};
