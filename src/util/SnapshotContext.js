import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";
import {
  getWebJson,
  getThing,
  createThing,
  getThingsBySubject,
  getThings,
} from "stack-js/src/util/database";
import { zuluTime } from "stack-js/src/util/time";
import { useSubscriber } from "./SubscriberContext";
import { processList, screenMessage, isNumber } from "stack-js/src/util/events";
import { formatThingsAsMessages, ThingsContext } from "./ThingsContext";

// DEV FLAG - Set to true to enable alerts testing
const ENABLE_ALERTS_DEV = true;
const ENABLE_SNAPSHOT_EVENTS = false;

const SnapshotContext = createContext();

export const useSnapshot = (signalId, signal) => {
  const context = useContext(SnapshotContext);
  if (!context) {
    throw new Error("useMessages must be used within a MessagesProvider");
  }

  const { signalsState, getSignalContext } = context;

  // Initialize in useEffect when the hook is used
  useEffect(() => {
    if (signalId && signal && !signalsState[signalId]) {
      const signalContext = getSignalContext(signalId, signal);
      if (signalContext.initializeSignal) {
        signalContext.initializeSignal();
      }
    }
  }, [signalId, signal?.id, signal?.token, signalsState, getSignalContext]);

  return getSignalContext(signalId, signal);
};

export const SnapshotProvider = ({ children }) => {
  // Store all signals' state in a map keyed by signal ID
  const [signalsState, setSignalsState] = useState({});

  const stackPrefix = "https://stackr.ca";
  const apiPrefix = process.env.NEXT_PUBLIC_STACK_AUTH_DOMAIN;
  const windowSize = 50;

  const { token: subscriberToken } = useSubscriber();

  const thingsContextValue = useContext(ThingsContext);
  const alertsInjectedRef = useRef(new Set());

  const filterAndGroupAlerts = (alertMessages) => {
    const grouped = new Map();

    alertMessages.forEach((alert) => {
      const condition = alert?.thingData?.variables?.condition;

      // Skip non-condition alerts or alerts without proper structure
      if (!condition) {
        // Show standalone alerts that aren't condition-based
        grouped.set(alert.uuid || alert.subject, {
          latest: alert,
          history: [alert],
          hasResolved: false,
        });
        return;
      }

      const isResolved = condition.reason === "condition_resolved";

      // Create grouping key from: signalId + conditionType (NO value)
      const signalId = alert.signalId || "unknown";
      const conditionType = condition.conditionType || "unknown";
      const key = `${signalId}-${conditionType}`;

      if (!grouped.has(key)) {
        grouped.set(key, {
          latest: alert,
          history: [alert],
          hasResolved: isResolved,
          lastTriggered: isResolved ? null : alert,
          lastResolved: isResolved ? alert : null,
        });
      } else {
        const entry = grouped.get(key);
        entry.history.push(alert);

        const alertTime = new Date(alert.createdAt || alert.at);

        // Track the most recent triggered and resolved separately
        if (isResolved) {
          entry.hasResolved = true;
          if (
            !entry.lastResolved ||
            alertTime >
              new Date(entry.lastResolved.createdAt || entry.lastResolved.at)
          ) {
            entry.lastResolved = alert;
          }
        } else {
          if (
            !entry.lastTriggered ||
            alertTime >
              new Date(entry.lastTriggered.createdAt || entry.lastTriggered.at)
          ) {
            entry.lastTriggered = alert;
          }
        }

        // Update latest to most recent overall
        if (alertTime > new Date(entry.latest.createdAt || entry.latest.at)) {
          entry.latest = alert;
        }
      }
    });

    // Filter logic: show last TRIGGERED, or last TRIGGERED+RESOLVED pair
    const filteredAlerts = [];
    grouped.forEach((entry) => {
      const latestIsResolved =
        entry.latest?.thingData?.variables?.condition?.reason ===
        "condition_resolved";

      if (latestIsResolved) {
        // Show the TRIGGERED + RESOLVED pair
        // The latest is RESOLVED, so show both lastTriggered and lastResolved
        if (entry.lastTriggered && entry.lastResolved) {
          filteredAlerts.push({
            ...entry.lastResolved, // Show resolved as main
            _alertHistory: entry.history.sort(
              (a, b) =>
                new Date(a.createdAt || a.at) - new Date(b.createdAt || b.at)
            ),
            _hasResolvedInHistory: true,
            _triggeredAlert: entry.lastTriggered,
          });
        } else if (entry.lastResolved) {
          // Only have resolved, no triggered (edge case)
          filteredAlerts.push({
            ...entry.lastResolved,
            _alertHistory: entry.history.sort(
              (a, b) =>
                new Date(a.createdAt || a.at) - new Date(b.createdAt || b.at)
            ),
            _hasResolvedInHistory: true,
          });
        }
      } else {
        // Latest is TRIGGERED - show only the triggered alert
        if (entry.lastTriggered) {
          filteredAlerts.push({
            ...entry.lastTriggered,
            _alertHistory: entry.history.sort(
              (a, b) =>
                new Date(a.createdAt || a.at) - new Date(b.createdAt || b.at)
            ),
            _hasResolvedInHistory: entry.hasResolved,
          });
        }
      }
    });

    return filteredAlerts;
  };

  // Initialize state for a new signal
  const initializeSignal = useCallback(
    (signalId, signal) => {
      if (!signalsState[signalId]) {
        setSignalsState((prev) => ({
          ...prev,
          [signalId]: {
            signal: signal,
            manifest: signal?.manifest || null,
            snapshot: null,
            collatedSnapshot: null,
            thingReport: null,
            thing: null,
            loadingPrior: false,
            loadingMore: false,
            countPast: 0,
            countFuture: 0,
lastUpdated: null,
lastFetchTime: null,
          },
        }));
      }
    },
    [signalsState]
  );

  // Update state for a specific signal
  const updateSignalState = useCallback((signalId, updates) => {
    setSignalsState((prev) => ({
      ...prev,
      [signalId]: {
        ...prev[signalId],
        ...updates,
      },
    }));
  }, []);

  // Watch for ThingsContext updates and refetch snapshots
/*
  useEffect(() => {
    if (!thingsContextValue?.allThings) {
      return;
    }

    console.log(
      "MessagesContext: ThingsContext data updated, checking if refetch needed"
    );

    // When ThingsContext updates, refetch snapshots for all active signals
    Object.entries(signalsState).forEach(([signalId, state]) => {
      const signal = state.signal;
      if (signal && state.collatedSnapshot) {
        console.log(
          `MessagesContext: Refetching snapshot for signal ${signalId} due to ThingsContext update`
        );
        fetchSnapshot(signal, 0);
      }
    });
  }, [thingsContextValue?.allThings]); // Trigger when allThings changes
*/
  useEffect(() => {
    if (!signalsState) {
      return;
    }
  }, [signalsState]);

const updateSnapshot = useCallback((signalId, snapshot) => {
  updateSignalState(signalId, { snapshot });
}, [updateSignalState]);

// PRESERVED - paged events fetch, not currently used
// MessagesContext handles event fetching via direct DB queries
const fetchPagedEvents = useCallback(async (signal, direction = 0) => {
  const signalId = signal.id;
  
  let modifier = `-events-now-offset-5-window-${windowSize}-direction-prior`;
  if (direction < 0) {
    modifier = `-events-now-offset-${windowSize * (-1 * direction)}-window-${windowSize}-direction-prior`;
  }
  if (direction > 0) {
    modifier = `-events-now-offset-${windowSize * direction}-window-${windowSize}-direction-post`;
  }

  const url = `${stackPrefix}/snapshot/${signal.id}/hey${modifier}.json`;
  const result = await getWebJson(url, signal.token);
  return result;
}, [windowSize]);

const fetchSnapshot = useCallback(async (signal, direction = 0) => {
  if (!signal?.id || !signal?.token) return;
  const signalId = signal.id;

  initializeSignal(signalId, signal);
  updateSignalState(signalId, { loading: true });

  try {
    const url = `${stackPrefix}/snapshot/${signal.id}/hey.json`;
    const result = await getWebJson(url, signal.token);
    if (!result) return;

    const data = result?.thingReport?.snapshot || result;
    const metadata = result?.thingReport ? {
      runtime: result.thingReport.runtime,
      period: result.thingReport.period,
      text: result.thingReport.text,
    } : null;

    updateSignalState(signalId, {
      snapshot: { ...data, _metadata: metadata },
      loading: false,
lastUpdated: new Date(),
lastFetchTime: Date.now()
    });
  } catch (error) {
    console.error("SnapshotContext fetchSnapshot error", error);
    updateSignalState(signalId, { loading: false });
  }
}, [initializeSignal, updateSignalState]);

  // Fetch snapshot data
  const derpdippyfetchSnapshot = useCallback(
    async (signal, direction = 0) => {
      //   return; // DISABLED - MessagesContext handles events now

      if (!signal?.id || !signal?.token) {
        console.warn("MessagesContext no signal id or token");
        return;
      }
      const signalId = signal.id;
      let alertMessages = [];

      // Get alerts for this specific signal
      const signalThingsContext =
        thingsContextValue?.getSignalContext(signalId);
      const signalAlerts = signalThingsContext?.filteredThings || [];
      const signalThingsLoading = signalThingsContext?.loading;

      console.log("MessagesContext signalAlerts", signalAlerts);

      // If alerts are already loaded, mark as injected immediately
      if (!signalThingsLoading && signalAlerts?.length > 0) {
        console.log(
          "MessagesContext: Alerts already loaded at init for",
          signalId
        );
        alertsInjectedRef.current.add(signalId);
      }

      // KEY DIAGNOSTIC LOG
      console.log("MessagesContext 🔍 fetchSnapshot called:", {
        signalId,
        direction,
        alertsLoading: signalThingsLoading,
        alertsCount: signalAlerts?.length || 0,
        timestamp: new Date().toISOString(),
      });

      // Format alerts as messages if enabled
      if (ENABLE_ALERTS_DEV && signalAlerts && signalAlerts.length > 0) {
        console.log("MessagesContext signalAlerts", signalAlerts);

        ////
        //        alertMessages = formatThingsAsMessages(signalAlerts);
        const rawAlertMessages = formatThingsAsMessages(signalAlerts);
        alertMessages = filterAndGroupAlerts(rawAlertMessages);

        console.log(
          "MessagesContext: Injecting alerts for signal",
          signalId,
          alertMessages
        );
      }

      console.log("MessagesContext alertMessages", alertMessages);

      initializeSignal(signalId, signal);

      const loadingKey = direction < 0 ? "loadingPrior" : "loadingMore";
      updateSignalState(signalId, { [loadingKey]: true });


      let modifier = `-events-now-offset-5-window-${windowSize}-direction-prior`;

      if (direction < 0) {
        modifier = `-events-now-offset-${
          windowSize * (-1 * direction)
        }-window-${windowSize}-direction-prior`;
      }

      if (direction > 0) {
        modifier = `-events-now-offset-${
          windowSize * direction
        }-window-${windowSize}-direction-post`;
      }

      const url = `${stackPrefix}/snapshot/${signal.id}/hey${modifier}.json`;

      try {
        const result = await getWebJson(url, signal.token);

        if (!result) {
          console.error(
            "MessagesContext alertMessages no result",
            alertMessages
          );

          updateSignalState(signalId, {
            collatedSnapshot: {
              events: alertMessages,
              refreshedAt: new Date().toISOString(),
            },
            [loadingKey]: false,
          });

          return;
        }

        if (result && result.thingReport === false) {
          console.error(
            "MessagesContext alertMessages no thingReport",
            alertMessages
          );

          updateSignalState(signalId, {
            collatedSnapshot: {
              events: alertMessages,
              refreshedAt: new Date().toISOString(),
            },
            [loadingKey]: false,
          });

          return;
        }

        const newSnapshot = result?.thingReport?.snapshot || result;
        const newThingReport = result?.thingReport
          ? result
          : { thingReport: { snapshot: result } };

        updateSignalState(signalId, {
          snapshot: newSnapshot,
          thingReport: newThingReport,
          [loadingKey]: false,
        });
      if (ENABLE_SNAPSHOT_EVENTS) {
        // Fetch child snapshots and alerts if manifest has associations
        let childEvents = [];
        let childAlertMessages = [];
        const manifest = signalsState[signalId]?.manifest || signal?.manifest;

        console.log("MessagesContext: 🔍 MANIFEST CHECK:", {
          signalId,
          hasManifest: !!manifest,
          hasAssociations: !!manifest?.thing?.associations,
          associationsLength: manifest?.thing?.associations?.length || 0,
          manifestSource: signalsState[signalId]?.manifest
            ? "signalsState"
            : signal?.manifest
            ? "signal prop"
            : "NONE",
          manifest,
        });

        if (
          manifest?.thing?.associations &&
          manifest.thing.associations.length > 0
        ) {
          console.log(
            "MessagesContext: Fetching child snapshots and alerts for associations",
            manifest.thing.associations
          );

          const childPromises = manifest.thing.associations.map(
            async (childId) => {
              console.log("MessagesContext childId", childId);
              try {
                // Fetch child snapshot
                const childUrl = `${stackPrefix}/snapshot/${childId}/hey${modifier}.json`;
                const childResult = await getWebJson(childUrl, signal.token);

                let childSnapshotEvents = [];

                //console.log("MessagesContext childResult", childResult);
                if (
                  childResult?.thingReport?.snapshot?.events ||
                  childResult?.events
                ) {
                  const childSnapshot =
                    childResult?.thingReport?.snapshot || childResult;

                  //console.log("MessagesContext childSnapshot.events", childSnapshot.events);
                  const childEventsList = processList(
                    childSnapshot.events || []
                  );

                  //console.log("MessagesContext childEventsList", childEventsList);

                  childSnapshotEvents = childEventsList
                    .filter((msg) => screenMessage(msg))
                    .map((msg) => ({
                      ...msg,
                      signalId: childId,
                      createdAt: msg.at,
                      text: msg.subject,
                      subject:
                        (isNumber(msg?.key) ? "" : msg.key + " ") + msg.subject,
                    }));

                  console.log("🔍 Child events after processing:", {
                    childId,
                    rawCount: childEventsList.length,
                    afterScreen: childSnapshotEvents.length,
                    sampleEvent: childSnapshotEvents[0],
                    hasSub: childSnapshotEvents[0]?.subject,
                    childSnapshotEvents,
                    childSnapshotEvents,
                  });
                }

                // Fetch child alerts
                let childAlerts = [];
                if (ENABLE_ALERTS_DEV) {
                  const childThingsContext =
                    thingsContextValue?.getSignalContext(childId);
                  const childThingsAlerts =
                    childThingsContext?.filteredThings || [];

                  if (childThingsAlerts && childThingsAlerts.length > 0) {
                    ////
                    //                  childAlerts = formatThingsAsMessages(childThingsAlerts).map(

                    const rawChildAlerts =
                      formatThingsAsMessages(childThingsAlerts);
                    childAlerts = filterAndGroupAlerts(rawChildAlerts).map(
                      (alert) => ({
                        ...alert,
                        signalId: childId,
                      })
                    );
                    console.log(
                      `MessagesContext: Found ${childAlerts.length} alerts for child ${childId}`
                    );
                  }
                }
                console.log(
                  "MessagesContext childSnapshotEvents childAlerts",
                  childSnapshotEvents,
                  childAlerts
                );
                return {
                  events: childSnapshotEvents,
                  alerts: childAlerts,
                };
              } catch (error) {
                console.error(
                  `MessagesContext: Error fetching child ${childId}`,
                  error
                );
                return { events: [], alerts: [] };
              }
            }
          );

          const childResults = await Promise.all(childPromises);
          childEvents = childResults.flatMap((r) => r.events);
          console.log("MessagesContext childEvents", childEvents);
          childAlertMessages = childResults.flatMap((r) => r.alerts);
          console.log(
            "MessagesContext: Fetched child events",
            childEvents.length,
            "and child alerts",
            childAlertMessages.length
          );
        }

        // Merge events into collated snapshot - ALWAYS run this, even if no events
        setSignalsState((prev) => {
          const currentState = prev[signalId];

          // Fetch alerts FRESH at merge time to avoid race condition
          const signalThingsContext =
            thingsContextValue?.getSignalContext(signalId);
          const signalAlerts = signalThingsContext?.filteredThings || [];
          const freshAlertMessages =
            ENABLE_ALERTS_DEV && signalAlerts?.length > 0
              ? formatThingsAsMessages(signalAlerts)
              : [];

          const prevEvents = Array.isArray(
            currentState?.collatedSnapshot?.events
          )
            ? currentState.collatedSnapshot.events
            : [];

          let m = [];

          // Only process snapshot events if they exist
          if (newSnapshot?.events) {
            const l = processList(newSnapshot.events);

            m = l
              .filter((msg) => {
                return screenMessage(msg);
              })
              .map((l1) => {
                const showKey = !isNumber(l1?.key);
                return {
                  ...l1,
                  signalId: signalId,
                  createdAt: l1.at,
                  text: l1.subject,
                  subject: (showKey ? l1.key + " " : "") + l1.subject,
                };
              });
          }

          // DEDUPLICATE: Combine all events and remove duplicates by UUID or timestamp+subject
          console.log("MessagesContext freshAlertMessages", freshAlertMessages);

          const allEvents = [
            ...prevEvents,
            ...(Array.isArray(m) ? m : []),
            ...childEvents,
            ...childAlertMessages,
            ...freshAlertMessages,
          ];

          // Deduplicate by UUID (or at+subject for messages without UUID)
          const eventsMap = new Map();
          allEvents.forEach((event) => {
            const key = event.uuid || `${event.at}-${event.subject}`;
            if (!eventsMap.has(key)) {
              eventsMap.set(key, event);
            }
          });

          const collatedEvents = Array.from(eventsMap.values()).sort((a, b) => {
            const dateA = new Date(a.createdAt || a.at);
            const dateB = new Date(b.createdAt || b.at);
            return dateA - dateB;
          });

          console.log("MessagesContext 📊 Collation complete:", {
            signalId,
            prevEventsCount: prevEvents.length,
            newEventsCount: m?.length || 0,
            childEventsCount: childEvents.length,
            childAlertsCount: childAlertMessages.length,
            parentAlertsCount: alertMessages.length,
            totalCollated: collatedEvents.length,
          });

          return {
            ...prev,
            [signalId]: {
              ...currentState,
              collatedSnapshot: {
                ...currentState?.collatedSnapshot,
                events: collatedEvents,
                refreshedAt:
                  newSnapshot?.refreshedAt || new Date().toISOString(),
              },
            },
          };
        });
}


      } catch (error) {
        console.error("MessagesContext fetchSnapshot error", error);
        updateSignalState(signalId, { [loadingKey]: false });
      }
    },
    [
      initializeSignal,
      updateSignalState,
      windowSize,
      signalsState,
      thingsContextValue,
    ]
  );

  /////
  // Fetch thing data for a specific signal
  const fetchThing = useCallback(
    async (signal) => {
      if (!signal?.id || !signal?.token) {
        return;
      }

      const signalId = signal.id;

      try {
        const r = await getThing(
          { uuid: signal.id, to: apiPrefix + "/api/browndog" },
          signal.token
        );

        const thing = r.data.thing;

        if (thing === false) {
          const createResult = await createThing(
            "https://stackr.ca/api/browndog",
            {
              subject: "signal",
              agentInput: {
                item: { itemId: signal?.itemId },
                token: signal?.token,
              },
            },
            signal?.token
          );
          updateSignalState(signalId, { thing: createResult.thing });
        } else {
          updateSignalState(signalId, { thing });
        }
      } catch (error) {
        console.error("MessagesContext fetchThing error", error);
      }
    },
    [updateSignalState, apiPrefix]
  );

  // Get context for a specific signal
  const getSignalContext = useCallback(
    (signalId, signal) => {
      const state = signalsState[signalId] || {
        signal: signal,
        manifest: signal?.manifest || null,
        snapshot: null,
        collatedSnapshot: null,
        thingReport: null,
        thing: null,
        loadingPrior: false,
        loadingMore: false,
        countPast: 0,
        countFuture: 0,
      };

      // Get filtered things for this specific signal from ThingsContext
      const signalThingsContext =
        thingsContextValue?.getSignalContext(signalId);
      //    const signalThings = signalThingsContext?.filteredThings || [];
      const signalThingsLoading = signalThingsContext?.loading || false;

      const signalAlerts = signalThingsContext?.filteredThings || [];

      // Check if we need to inject alerts
      if (
        !signalThingsLoading &&
        signalAlerts?.length > 0 &&
        !alertsInjectedRef.current.has(signalId) &&
        state.collatedSnapshot
      ) {
        console.log(
          "MessagesContext: Alerts ready in getSignalContext, scheduling refetch for",
          signalId
        );
        alertsInjectedRef.current.add(signalId);
        setTimeout(() => {
          if (signal) {
            fetchSnapshot(signal, 0);
          }
        }, 0);
      }

      return {
        ...state,
          refetch: () => fetchSnapshot(signal),
signalThings: signalAlerts,
        signalThingsLoading,
        getMorePrior: (signal) => {
          const newCount = state.countPast - 1;
          updateSignalState(signalId, { countPast: newCount });
          fetchSnapshot(signal, newCount);
        },
        getMoreCurrent: (signal) => {
          const newCount = state.countFuture + 1;
          updateSignalState(signalId, { countFuture: newCount });
          fetchSnapshot(signal, newCount);
        },
        fetchSnapshot: (signal, direction) => fetchSnapshot(signal, direction),
        fetchThing: (signal) => fetchThing(signal),
        initializeSignal: () => initializeSignal(signalId),
        windowSize,
      };
    },
    [
      signalsState,
      updateSignalState,
      fetchSnapshot,
      fetchThing,
      initializeSignal,
      windowSize,
      thingsContextValue,
updateSnapshot,
    ]
  );
/*
  useEffect(() => {
    console.log("🔄 MessagesContext: Checking for loaded alerts", {
      signalsStateKeys: Object.keys(signalsState),
      thingsContextExists: !!thingsContextValue,
    });

    Object.entries(signalsState).forEach(([signalId, state]) => {
      const signal = state.signal;
      if (!signal || !state.collatedSnapshot) {
        console.log(
          `MessagesContext ⏭️ Skipping signal ${signalId}: signal=${!!signal}, hasSnapshot=${!!state.collatedSnapshot}`
        );
        return;
      }

      const signalThingsContext =
        thingsContextValue?.getSignalContext(signalId);
      const signalThingsLoading = signalThingsContext?.loading;
      const signalAlerts = signalThingsContext?.filteredThings || [];

      console.log("MessagesContext 🔄 Alert loading state check:", {
        signalId,
        loading: signalThingsLoading,
        alertsCount: signalAlerts?.length || 0,
        alreadyInjected: alertsInjectedRef.current.has(signalId),
        hasCollatedSnapshot: !!state.collatedSnapshot,
      });

      if (
        !signalThingsLoading &&
        signalAlerts?.length > 0 &&
        !alertsInjectedRef.current.has(signalId)
      ) {
        console.log(
          "MessagesContext ✅ Alerts finished loading, triggering refetch for signal:",
          signalId
        );
        alertsInjectedRef.current.add(signalId);
        fetchSnapshot(signal, 0);
      }
    });
  }, [thingsContextValue, fetchSnapshot]);
*/
  const value = {
    getSignalContext,
    signalsState,
updateSnapshot
  };

  return (
    <SnapshotContext.Provider value={value}>
      {children}
    </SnapshotContext.Provider>
  );
};
