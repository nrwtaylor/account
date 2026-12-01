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
  getThings,
} from "stack-js/src/util/database";

import {} from "stack-js/src/util/stack";

import { smartDateline } from "stack-js/src/util/dateline";

import { zuluTime } from "stack-js/src/util/time";
import { useSubscriber } from "./SubscriberContext";
import {
  screenMessage,
  isNumber,
  processEvents,
  hydrateDateline,
  isEvent,
  processList,
} from "stack-js/src/util/events";
import { formatThingsAsMessages, ThingsContext } from "./ThingsContext";
import { useThing } from "./ThingContext";

import { ManifestsContext } from "./ManifestsContext";

// DEV FLAG - Set to true to enable alerts testing
const ENABLE_ALERTS_DEV = true;

const stackPrefix = "https://stackr.ca";
//  const apiPrefix = process.env.NEXT_PUBLIC_STACK_AUTH_DOMAIN;
const apiPrefix = "https://stackr.ca/api/browndog/";

const MessagesContext = createContext();


export const transformThingsToEvents = async (rawThings, token, id) => {

      const rawProcessed = await processEvents(rawThings, token);
      const processed = processList(rawProcessed);



      const events = processed.map((event) => {

        const fullyQualified = event.datelineAt && !/X/.test(event.datelineAt);
        const { dateline, temporal } = fullyQualified
          ? {}
          : smartDateline(event);
        const at = fullyQualified
          ? event.datelineAt
          : !dateline || dateline.startsWith("TTTT")
          ? null
          : hydrateDateline(dateline);

        return {
          ...event,
          signalId: id,
          text: event.subject,
          at,
          temporal,
          createdAt: event.createdAt,
        };
      });

return events;

};


export const useMessages = (signalId, signal) => {
  const context = useContext(MessagesContext);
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



export const MessagesProvider = ({ children }) => {
  const manifestsContext = useContext(ManifestsContext);
  const { seedCache } = useThing();
  // Store all signals' state in a map keyed by signal ID
  const [signalsState, setSignalsState] = useState({});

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
            skipPrior: 0,
            skipMore: 0,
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

  useEffect(() => {
    if (!signalsState) {
      return;
    }
  }, [signalsState]);

  // Helper: Calculate year-month string with offset from a reference date
  const getMonthWithOffset = (referenceDate, monthOffset) => {
    const date = new Date(referenceDate);
    date.setMonth(date.getMonth() + monthOffset);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    return { year, month, yearMonth: `${year}-${month}` };
  };

  const derpbuildEventsDatagram = (
    signalId,
    nowTime,
    windowSize,
    direction = 0,
    boundaryTime = null
  ) => {
    const now = new Date(nowTime);
    const ref = boundaryTime ? new Date(boundaryTime) : now;
    console.log(
      "buildEventsDatagram",
      signalId,
      nowTime,
      windowSize,
      direction,
      boundaryTime
    ),
      ref;

    if (direction === 0) {
      updateSignalState(signalId, { skipPrior: 0, skipMore: 0 });
      return [
        // Past - real dated events
        {
          subject: "*",
          nomFrom: signalId,
          agentInput: {
            limit: windowSize,
            skip: 0,
            sortDirection: "desc",
            mustExist: ["variables.dateline"],
            dateRanges: [
              {
                field: "variables.dateline.hydratedDateline",
                lte: now.toISOString(),
              },
              { field: "variables.dateline.dateline", regex: "^[0-9]{4}" },
            ],
          },
        },
        // Future - real dated events
        {
          subject: "*",
          nomFrom: signalId,
          agentInput: {
            limit: windowSize,
            skip: 0,
            sortDirection: "asc",
            mustExist: ["variables.dateline"],
            dateRanges: [
              {
                field: "variables.dateline.hydratedDateline",
                gte: now.toISOString(),
              },
              { field: "variables.dateline.dateline", regex: "^[0-9]{4}" },
            ],
          },
        },
        // Past - XXXX events (by-catch, within horizon)
        {
          subject: "*",
          nomFrom: signalId,
          agentInput: {
            limit: windowSize,
            skip: 0,
            sortDirection: "desc",
            mustExist: ["variables.dateline"],
            dateRanges: [
              {
                field: "variables.dateline.hydratedDateline",
                lte: now.toISOString(),
              },
              { field: "variables.dateline.dateline", regex: "^XXXX" },
            ],
          },
        },
        // Future - XXXX events (by-catch, within horizon)
        {
          subject: "*",
          nomFrom: signalId,
          agentInput: {
            limit: windowSize,
            skip: 0,
            sortDirection: "asc",
            mustExist: ["variables.dateline"],
            dateRanges: [
              {
                field: "variables.dateline.hydratedDateline",
                gte: now.toISOString(),
              },
              { field: "variables.dateline.dateline", regex: "^XXXX" },
            ],
          },
        },
      ];
    }

    return [
      {
        subject: "*",
        nomFrom: signalId,
        agentInput: {
          limit: windowSize,
          skip: 0,
          sortDirection: direction < 0 ? "desc" : "asc",
          mustExist: ["variables.dateline"],
          dateRanges: [
            {
              field: "variables.dateline.hydratedDateline",
              ...(direction < 0
                ? { lte: ref.toISOString() }
                : { gte: ref.toISOString() }),
            },
          ],
        },
      },
    ];
  };

  const paginateThings = async (apiPrefix, datagram, token) => {
    const result = await getThings(apiPrefix, datagram, token);
    if (!result || result.status === "error") {
      console.error("MessagesContext paginateThings error", result?.error);
      return [];
    }
    return (result?.things || []).filter(
      (t) => t?.variables?.event?.isValidEvent
    );
  };


  const fetchEventsForSignal = async (id, token, datagram) => {
    if (!id || !token) return { events: [], alerts: [] };

    try {
      const rawThings = await paginateThings(
        apiPrefix,
        { ...datagram, nomFrom: id },
        token
      );

      console.log("MessagesContext fetchEventsForSignal", {
        id: id.slice(0, 4),
        rawThingsCount: rawThings.length,
      });

      if (!rawThings.length) return { events: [], alerts: [] };

const events = await transformThingsToEvents(rawThings, token, id);

/*
      const rawProcessed = await processEvents(rawThings, token);
      const processed = processList(rawProcessed);

      const events = processed.map((event) => {

        const fullyQualified = event.datelineAt && !/X/.test(event.datelineAt);
        const { dateline, temporal } = fullyQualified
          ? {}
          : smartDateline(event);
        const at = fullyQualified
          ? event.datelineAt
          : !dateline || dateline.startsWith("TTTT")
          ? null
          : hydrateDateline(dateline);

        return {
          ...event,
          signalId: id,
          text: event.subject,
          at,
          temporal,
          createdAt: event.createdAt,
        };
      });
*/ 
      // Get alerts for this signal
      const signalThingsContext = thingsContextValue?.getSignalContext(id);
      const signalAlerts = signalThingsContext?.filteredThings || [];
      let alerts = [];
      if (ENABLE_ALERTS_DEV && signalAlerts?.length > 0) {
        alerts = filterAndGroupAlerts(formatThingsAsMessages(signalAlerts)).map(
          (alert) => ({
            ...alert,
            signalId: id,
          })
        );
      }

      return { events, alerts };
    } catch (error) {
      console.error(
        `MessagesContext fetchEventsForSignal error for ${id.slice(0, 4)}`,
        error
      );
      return { events: [], alerts: [] };
    }
  };

  // Helper: Fetch and process child events

  const fetchInProgressRef = useRef(new Set());

  const fetchSnapshot = useCallback(
    async (signal, direction = 0, boundaryTime = null, skip = 0) => {
      if (!signal?.id || !signal?.token) {
        console.warn("MessagesContext no signal id or token");
        return;
      }
      const signalId = signal.id;

      console.log("fetchSnapshot pagination skip", skip, direction);

      const fetchKey = `${signalId}-${direction}`;
      if (fetchInProgressRef.current.has(fetchKey)) {
        console.log(
          `MessagesContext: Fetch already in progress for ${fetchKey}, skipping`
        );
        return;
      }

      fetchInProgressRef.current.add(fetchKey);

      let collatedEventsToSeed = [];
      const loadingKey = direction < 0 ? "loadingPrior" : "loadingMore";

      try {
        initializeSignal(signalId, signal);
        updateSignalState(signalId, { [loadingKey]: true });

        const now = new Date();
        const nowTime = now.toISOString();
        const effectiveWindowSize = signal?.agentInput?.nearFutureOnly
          ? 20
          : windowSize;
        const nearFutureOnly = signal?.agentInput?.nearFutureOnly;

        const currentYear = now.getFullYear().toString();
        const currentMonth = String(now.getMonth() + 1).padStart(2, "0");
        //    const excludePattern = `^(?!XXXX-XX-XX|${currentYear}-XX-XX|${currentYear}-${currentMonth}-XX)`;

        const excludePattern = `^.{8}(?!XX)`;

        const buildDatagram = (
          nomFrom,
          sortDirection,
          dateRange,
          skipCount = 0
        ) => ({
          subject: "*",
          nomFrom,
          agentInput: {
            limit: effectiveWindowSize,
            skip: skipCount,
            sortDirection,
            mustExist: ["variables.dateline"],
            dateRanges: [
              dateRange,
              { field: "variables.dateline.dateline", regex: excludePattern },
            ],
          },
        });

        //const now = new Date();

        // Start of today in local time, expressed as UTC
        const localMidnightYesterday = new Date(
          now.getFullYear(),
          now.getMonth(),
          now.getDate() - 1,
          0,
          0,
          0,
          0
        );

        // Start of tomorrow in local time, expressed as UTC
        const localMidnightTomorrow = new Date(
          now.getFullYear(),
          now.getMonth(),
          now.getDate() + 1,
          0,
          0,
          0,
          0
        );

        let allParentEvents = [];
        let parentAlerts = [];

        if (direction === 0) {
          updateSignalState(signalId, { skipPrior: 0, skipMore: 0 });
          const pastResult = await fetchEventsForSignal(
            signalId,
            signal.token,
            buildDatagram(signalId, "desc", {
              field: "variables.dateline.hydratedDateline",
              lte: localMidnightTomorrow.toISOString(),
            })
          );
          parentAlerts = pastResult.alerts;

          const futureResult = await fetchEventsForSignal(
            signalId,
            signal.token,
            buildDatagram(signalId, "asc", {
              field: "variables.dateline.hydratedDateline",
              gte: localMidnightYesterday.toISOString(),
            })
          );
          allParentEvents = [...pastResult.events, ...futureResult.events];
        } else {
          // Pagination - use buildDatagram with excludePattern
          const paginationResult = await fetchEventsForSignal(
            signalId,
            signal.token,
            buildDatagram(
              signalId,
              direction < 0 ? "desc" : "asc",
              {
                field: "variables.dateline.hydratedDateline",
                ...(direction < 0
                  ? { lte: localMidnightTomorrow.toISOString() }
                  : { gte: localMidnightYesterday.toISOString() }),
              },
              skip
            )
          );
          allParentEvents = paginationResult.events;
          parentAlerts = paginationResult.alerts;
        }

        updateSignalState(signalId, {
          lastFetchCount: allParentEvents.length,
          lastFetchDirection: direction,
        });

        console.log("MessagesContext allParentEvents", {
          count: allParentEvents.length,
          signalId: signalId.slice(0, 4),
        });

        const newSnapshot = {
          events: allParentEvents,
          refreshedAt: new Date().toISOString(),
        };

        updateSignalState(signalId, {
          snapshot: newSnapshot,
          thingReport: { thingReport: { snapshot: newSnapshot } },
          [loadingKey]: false,
        });

        // Child fetches
        let childEvents = [];
        let childAlertMessages = [];
        const manifest =
          manifestsContext?.getManifest(signalId) ||
          signalsState[signalId]?.manifest ||
          signal?.manifest;

        console.log("MessagesContext: 🔍 MANIFEST CHECK:", {
          signalId: signalId.slice(0, 4),
          hasManifest: !!manifest,
          associationsLength: manifest?.thing?.associations?.length || 0,
        });

        if (manifest?.thing?.associations?.length > 0) {
          const childResults = await Promise.all(
            manifest.thing.associations.map(async (childId) => {
              const childToken = manifestsContext?.getTokenForId(childId);
              if (!childToken) {
                console.log(
                  `MessagesContext: No token for child ${childId.slice(
                    0,
                    4
                  )}, skipping`
                );
                return { events: [], alerts: [] };
              }
              console.log(
                `MessagesContext: Fetching child ${childId.slice(0, 4)}`
              );

              if (direction === 0) {
                const childPastResult = await fetchEventsForSignal(
                  childId,
                  childToken,
                  buildDatagram(
                    childId,
                    "desc",
                    {
                      field: "variables.dateline.hydratedDateline",
                      lte: nowTime,
                    },
                    skip
                  )
                );
                const childFutureResult = await fetchEventsForSignal(
                  childId,
                  childToken,
                  buildDatagram(
                    childId,
                    "asc",
                    {
                      field: "variables.dateline.hydratedDateline",
                      gte: nowTime,
                    },
                    skip
                  )
                );
                return {
                  events: [
                    ...childPastResult.events,
                    ...childFutureResult.events,
                  ],
                  alerts: childPastResult.alerts,
                };
              } else {
                // Child pagination - same boundary, same direction
                const childPaginationResult = await fetchEventsForSignal(
                  childId,
                  childToken,
                  buildDatagram(
                    childId,
                    direction < 0 ? "desc" : "asc",
                    {
                      field: "variables.dateline.hydratedDateline",
                      ...(direction < 0 ? { lte: nowTime } : { gte: nowTime }),
                    },
                    skip
                  )
                );
                return childPaginationResult;
              }
            })
          );

          childEvents = childResults.flatMap((r) => r.events);
          childAlertMessages = childResults.flatMap((r) => r.alerts);

          console.log(
            "MessagesContext: child fetch summary",
            childResults.map((r, i) => ({
              child: manifest.thing.associations[i].slice(0, 4),
              events: r.events.length,
              alerts: r.alerts.length,
            }))
          );
        }

        // Merge into collated snapshot
        setSignalsState((prev) => {
          const currentState = prev[signalId];

          const signalThingsContext =
            thingsContextValue?.getSignalContext(signalId);
          const signalAlerts = signalThingsContext?.filteredThings || [];
          const freshAlertMessages =
            ENABLE_ALERTS_DEV && signalAlerts?.length > 0
              ? filterAndGroupAlerts(formatThingsAsMessages(signalAlerts))
              : [];

          const prevEvents = Array.isArray(
            currentState?.collatedSnapshot?.events
          )
            ? currentState.collatedSnapshot.events
            : [];

          const allEvents = [
            ...prevEvents,
            ...allParentEvents,
            ...parentAlerts,
            ...childEvents,
            ...childAlertMessages,
            ...freshAlertMessages,
          ];

          const eventsMap = new Map();
          allEvents.forEach((event) => {
            const key = event.uuid || `${event.at}-${event.subject}`;
            if (!eventsMap.has(key)) {
              eventsMap.set(key, event);
            }
          });

          const collatedEvents = Array.from(eventsMap.values()).sort((a, b) => {
            const dateA = new Date(a.at || a.createdAt);
            const dateB = new Date(b.at || b.createdAt);
            return dateA - dateB;
          });

          collatedEventsToSeed = collatedEvents;

          console.log("MessagesContext Collation complete:", {
            signalId: signalId.slice(0, 4),
            prevEventsCount: prevEvents.length,
            parentEventsCount: allParentEvents.length,
            childEventsCount: childEvents.length,
            childAlertsCount: childAlertMessages.length,
            freshAlertsCount: freshAlertMessages.length,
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

        setTimeout(() => {
          if (seedCache && collatedEventsToSeed.length > 0) {
            seedCache(collatedEventsToSeed);
          }
        }, 0);
      } catch (error) {
        console.error("MessagesContext fetchSnapshot error", error);
        updateSignalState(signalId, { [loadingKey]: false });
      } finally {
        fetchInProgressRef.current.delete(fetchKey);
      }
    },
    [
      initializeSignal,
      updateSignalState,
      windowSize,
      signalsState,
      thingsContextValue,
      manifestsContext,
      seedCache,
    ]
  );

  /////
  // Fetch thing data for a specific signal
  const fetchThing = useCallback(

    async (signal) => {
      if (!signal?.id || !signal?.token) {
        return;
      }


//return;

      const signalId = signal.id;

      try {
        const r = await getThing(
//          { uuid: signal.id, to: apiPrefix + "/api/browndog2" },
          { uuid: signal.id, to: apiPrefix  },
          signal.token
        );
        console.log("MessagesContext fetchThing r", r, signal.id, signal.token);

        const thing = r?.data?.thing;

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

      const signalThingsContext =
        thingsContextValue?.getSignalContext(signalId);
      const signalThingsLoading = signalThingsContext?.loading || false;
      const signalAlerts = signalThingsContext?.filteredThings || [];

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
          if (signal) fetchSnapshot(signal, 0);
        }, 0);
      }

      const getRealBoundary = (events, direction) => {
        const realEvents = events.filter((e) => e.at && !/^XXXX/.test(e.at));
        const sourceEvents = realEvents.length > 0 ? realEvents : events;
        if (direction === "earliest") {
          return sourceEvents.reduce((min, e) =>
            new Date(e.at) < new Date(min.at) ? e : min
          ).at;
        } else {
          return sourceEvents.reduce((max, e) =>
            new Date(e.at) > new Date(max.at) ? e : max
          ).at;
        }
      };

      return {
        ...state,
        signalThings: signalAlerts,
        signalThingsLoading,
        lastFetchCount: state.lastFetchCount,
        lastFetchDirection: state.lastFetchDirection,
        getMorePrior: (signal) => {
          const events = state.collatedSnapshot?.events;
          if (!events?.length) return;
          const skip = state.skipPrior || 0;
          updateSignalState(signalId, { skipPrior: skip + windowSize });
          fetchSnapshot(signal, -1, null, skip + windowSize);
        },
        getMoreCurrent: (signal) => {
          const events = state.collatedSnapshot?.events;
          if (!events?.length) return;
          const skip = state.skipMore || 0;
          updateSignalState(signalId, { skipMore: skip + windowSize });
          fetchSnapshot(signal, 1, null, skip + windowSize);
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
   ]
  );

  // Get context for a specific signal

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
        collatedSnapshotLength: state?.collatedSnapshot?.length,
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

  const value = {
    getSignalContext,
    signalsState,
  };

  return (
    <MessagesContext.Provider value={value}>
      {children}
    </MessagesContext.Provider>
  );
};
