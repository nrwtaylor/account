// DIAGNOSTIC ThingContext - Shows exactly what's being cached and why

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
useRef,
} from "react";
import {
  getThing,
  getThings,
  createThing,
  setThing,
  forgetThing,
} from "stack-js/src/util/database.js";
import { readToken } from "stack-js/src/util/token";

const ThingContext = createContext();

const apiPrefix = process.env.NEXT_PUBLIC_STACK_AUTH_DOMAIN;

// Helper to create a cache key from subject + token
const getCacheKey = (subject, token) => {
  const tokenPrefix = token.substring(0, 20);
  return `${subject}__${tokenPrefix}`;
};

// Export useThingWatcherBySubjectToken that watches and auto-creates
export const useThingWatcherBySubjectToken = (subject, token) => {
  const { things, subjectTokenToUuid, getThingBySubjectWithCreate } =
    useThing();
  const [thing, setThing] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!subject || !token) {
      setThing(null);
      return;
    }

    const cacheKey = getCacheKey(subject, token);
    const uuid = subjectTokenToUuid.get(cacheKey);

    if (uuid) {
      //alert("uuid found " + uuid);
      const cachedThing = things.get(uuid);
      console.log("useThingWatcherBySubjectToken: Cache lookup", {
        subject: subject.substring(0, 60),
        tokenPrefix: token.substring(0, 20),
        cacheKey,
        uuid,
        found: !!cachedThing,
      });
      //alert("cachedThing " + JSON.stringify(cachedThing))
      setThing(cachedThing);
    } else {
      //alert("no uuid found");
      // Not in cache - fetch/create it
      console.log("useThingWatcherBySubjectToken: Not in cache, fetching...", {
        subject: subject.substring(0, 60),
        tokenPrefix: token.substring(0, 20),
        cacheKey,
      });

      setLoading(true);
      getThingBySubjectWithCreate(subject, token)
        .then((fetchedThing) => {
          //alert("fetchedThing " + JSON.stringify(fetchedThing, null,2))
          console.log(
            "useThingWatcherBySubjectToken: Fetched/created thing",
            fetchedThing?.uuid
          );
          setThing(fetchedThing?.thing);
        })
        .catch((e) => {
          console.error("useThingWatcherBySubjectToken: Error fetching", e);
          setThing(null);
        })
        .finally(() => {
          setLoading(false);
        });
    }
  }, [subject, token, things, subjectTokenToUuid, getThingBySubjectWithCreate]);

  return { thing, loading };
};

// Export it as a separate hook for watching by UUID only
export const useThingWatcherByUuid = (uuid) => {
  const { things } = useThing();
  const [thing, setThing] = useState(null);

  useEffect(() => {
    if (!uuid) {
      setThing(null);
      return;
    }

    const cachedThing = things.get(uuid);
    console.log("useThingWatcherByUuid: Cache lookup", {
      uuid,
      found: !!cachedThing,
    });
    setThing(cachedThing);
  }, [uuid, things]);

  return thing;
};

export const ThingProvider = ({ children }) => {
  // Cache: uuid -> thing
  const [things, setThings] = useState(new Map());

const thingTimestamps = useRef(new Map());

  // Cache: "subject__tokenPrefix" -> uuid
  const [subjectTokenToUuid, setSubjectTokenToUuid] = useState(new Map());

  const [loading, setLoading] = useState(new Set());

  // Keep subscription-specific caches separate if still needed
  const [subscriptionThings, setSubscriptionThings] = useState(new Map());
  const [subscriptionSubjectToUuid, setSubscriptionSubjectToUuid] = useState(
    new Map()
  );
  const [subscriptionLoading, setSubscriptionLoading] = useState(new Set());

const getThingByUuid = useCallback(async (uuid, token) => {
console.log("getThingByUuid");
  console.trace(`getThingByUuid called for ${uuid?.slice(0,8)}`);
  if (!uuid || !token) {console.warn("getThingByUuid no uuid or token", uuid, token);return null;}
  
  // Check cache with timestamp
  const cached = things.get(uuid);
  if (cached) {
    const cachedAt = thingTimestamps.current.get(uuid) || 0;
    const ageMs = Date.now() - cachedAt;
    if (ageMs < 5 * 60 * 1000) {
      console.log(`ThingContext: Cache hit for ${uuid.slice(0,4)}, age ${Math.round(ageMs/1000)}s`);
      return cached;
    }
    console.log(`ThingContext: Cache stale for ${uuid.slice(0,4)}, age ${Math.round(ageMs/1000)}s, refetching`);
  }

/*
  const result = await getThing({ uuid }, token);
  if (result?.uuid) {
    setThings(prev => {
      const next = new Map(prev);
      next.set(result.uuid, result);
      return next;
    });
    thingTimestamps.current.set(uuid, Date.now());
  }
  return result;
*/

const result = await getThing({ uuid }, token);
if (result?.uuid) {
  setThings(prev => {
    const next = new Map(prev);
    next.set(result.uuid, result);
    return next;
  });
  thingTimestamps.current.set(uuid, Date.now());
} else {
  // Cache the miss so we don't keep retrying
  thingTimestamps.current.set(uuid, Date.now());
}
return result;


}, [things]);

const derpgetThingByUuid = useCallback(async (uuid, token) => {
  if (!uuid || !token) return null;
  const result = await getThing({ uuid }, token);
  if (result?.uuid) {
    setThings(prev => {
      const next = new Map(prev);
      next.set(result.uuid, result);
      return next;
    });
  }
  return result;
}, []);


const seedCache = useCallback((eventsArray) => {
  eventsArray.forEach(event => {
    if (!event?.uuid || !event?.subject) return;
    setThings(prev => {
      const next = new Map(prev);
      if (!next.has(event.uuid)) {
        next.set(event.uuid, event);
        thingTimestamps.current.set(event.uuid, Date.now()); // ← mark as fresh
      }
      return next;
    });
  });
}, []);

const derpseedCache = useCallback((eventsArray) => {
  eventsArray.forEach(event => {
    if (!event?.uuid || !event?.subject) return;
    setThings(prev => {
      const next = new Map(prev);
      if (!next.has(event.uuid)) {
        next.set(event.uuid, event);
      }
      return next;
    });
  });
}, []);

  const getThingBySubject = useCallback(
    async (subject, token, signal = null, agents = null) => {
      if (!subject || !token) {
        console.warn("getThingBySubject: Missing subject or token");
        return {
          thing: null,
          thingReport: { error: "Missing subject or token" },
        };
      }

      const requestKey = `${subject}__${token.substring(0, 20)}`;

      console.log("getThingBySubject called", {
        subject: subject.substring(0, 60),
        tokenPrefix: token.substring(0, 20),
        requestKey,
      });

      try {
        const q = {
          subject: subject,
          agentInput: Object.assign(
            { limit: 10, searchType: "equal" },
            agents && agents.length > 0 ? { agents: agents } : {}
          ),
        };

        const r = await getThings(
          "https://stackr.ca/api/browndog/",
          q,
          token,
          0,
          signal
        );

        console.log("getThingBySubject response", {
          requestKey,
          thingsCount: r?.things?.length || 0,
          tokenPrefix: token.substring(0, 20),
        });

        const totalCount = r?.things?.length || 0;

        if (totalCount === 0) {
          return { thing: null, thingReport: { matches: 0 } };
        }

        const exactMatches = r.things;

        if (exactMatches.length === 0) {
          console.warn("getThingBySubject: No exact matches found");
          return {
            thing: null,
            thingReport: { ...r?.thingReport, matches: totalCount },
          };
        }

        const sorted = [...exactMatches].sort(
          (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
        );

        const oldest = sorted[0];
        console.log(`getThingBySubject: Returning result`, {
          requestKey,
          uuid: oldest.uuid,
          created: oldest.createdAt,
          tokenPrefix: token.substring(0, 20),
        });

        return {
          thing: oldest,
          thingReport: { ...r?.thingReport, matches: totalCount },
        };
      } catch (error) {
        if (error.name === "CanceledError" || error.code === "ERR_CANCELED") {
          console.log("getThingBySubject: Request was cancelled", {
            requestKey,
          });
          throw error;
        }

        console.error("getThingBySubject: Error", {
          requestKey,
          error: error.message,
        });
        return {
          thing: null,
          thingReport: { error: error.message, matches: 0 },
        };
      }
    },
    []
  );

  const getThingBySubjectWithCreate = useCallback(
    async (subject, token, useCache = true) => {
      if (!subject || !token) {
        console.warn("ThingContext: Missing subject or token");
        return null;
      }

      const cacheKey = getCacheKey(subject, token);

      console.log("getThingBySubjectWithCreate START", {
        subject: subject.substring(0, 60),
        tokenPrefix: token.substring(0, 20),
        cacheKey,
        useCache,
      });

      // CHECK CACHE FIRST (with token-specific key)
      if (useCache) {
        const cachedUuid = subjectTokenToUuid.get(cacheKey);
        if (cachedUuid) {
          const cachedThing = things.get(cachedUuid);
          if (cachedThing) {
            console.log(
              "✓ CACHE HIT for cacheKey:",
              cacheKey,
              "uuid:",
              cachedUuid
            );
            return cachedThing;
          }
        }
        console.log("✗ CACHE MISS for cacheKey:", cacheKey);
      }

      const { thing: thingData, thingReport } = await getThingBySubject(
        subject,
        token
      );

      console.log("ThingContext: getThingBySubject returned", {
        matches: thingReport.matches,
        thingUuid: thingData?.uuid,
        tokenPrefix: token.substring(0, 20),
      });

      if (!thingData) {
        console.log("Creating new thing", {
          subject: subject.substring(0, 60),
          tokenPrefix: token.substring(0, 20),
          cacheKey,
        });

        const createResult = await createThing(
          "https://stackr.ca/api/browndog/",
          {
            subject: subject,
          },
          token
        );

        const newThing = createResult?.thing || createResult;

        console.log("Created thing", {
          uuid: newThing?.uuid,
          tokenPrefix: token.substring(0, 20),
          cacheKey,
        });

        // CACHE THE NEW THING with token-specific key
        if (newThing?.uuid) {
          setThings((prev) => {
            const next = new Map(prev);
            next.set(newThing.uuid, newThing);
            console.log("💾 Cached new thing, cache size:", next.size);
            return next;
          });

          setSubjectTokenToUuid((prev) => {
            const next = new Map(prev);
            next.set(cacheKey, newThing.uuid);
            console.log(
              "💾 Cached subject+token -> uuid mapping:",
              cacheKey,
              "->",
              newThing.uuid
            );
            return next;
          });
        }

        return newThing;
      }

      // CACHE THE FETCHED THING with token-specific key
      if (thingData?.uuid) {
        setThings((prev) => {
          const next = new Map(prev);
          next.set(thingData.uuid, thingData);
          console.log("💾 Cached fetched thing, cache size:", next.size);
          return next;
        });

        setSubjectTokenToUuid((prev) => {
          const next = new Map(prev);
          next.set(cacheKey, thingData.uuid);
          console.log(
            "💾 Cached subject+token -> uuid mapping:",
            cacheKey,
            "->",
            thingData.uuid
          );
          return next;
        });
      }

      return thingData;
    },
    [getThingBySubject, things, subjectTokenToUuid]
  );

  const updateVariables = useCallback(
    async (uuid, u, token) => {
      //alert("ThingContext updateVariables " + uuid +" "+token)

      if (!uuid || !token) {
        console.warn("updateVariables: Missing uuid or token");
        return null;
      }
      //alert("ThingContext updateVariables " + uuid +" "+token)
      const thing = things.get(uuid);
      const variableUpdates = { ...thing?.variables, ...u };

      const requestKey = `${uuid}__${token.substring(0, 10)}`;
      console.log("updateVariables called", {
        uuid,
        updates: Object.keys(variableUpdates),
        requestKey,
      });

      try {
        const result = await setThing(
          uuid,
          {
            variables: variableUpdates,
          },
          token
        );

        const updatedThing = result?.data?.thing;

        console.log("updateVariables: Update successful", {
          uuid: updatedThing?.uuid,
          subject: updatedThing?.subject?.substring(0, 60),
          requestKey,
        });

        // Update cache
        if (updatedThing?.uuid) {
          setThings((prev) => {
            const next = new Map(prev);
            next.set(updatedThing.uuid, updatedThing);
            console.log("updateVariables: Updated cache, size:", next.size);
            return next;
          });

          // Update subject+token mapping
          if (updatedThing.subject) {
            const cacheKey = getCacheKey(updatedThing.subject, token);
            setSubjectTokenToUuid((prev) => {
              const next = new Map(prev);
              next.set(cacheKey, updatedThing.uuid);
              return next;
            });
          }

          console.log(
            "updateVariables: Cache updated for uuid:",
            updatedThing.uuid
          );
        }

        return updatedThing;
      } catch (error) {
        console.error("updateVariables: Error", {
          uuid,
          requestKey,
          error: error.message,
        });
        throw error;
      }
    },
    [things]
  );

  const clearCache = useCallback(() => {
    setThings(new Map());
    setSubjectTokenToUuid(new Map());
    setSubscriptionThings(new Map());
    setSubscriptionSubjectToUuid(new Map());
    console.log("✓ All caches cleared");
  }, []);

  const value = {
    getThingBySubject,
    getThingBySubjectWithCreate,
    updateVariables,
    subscriptionThings,
    things,
    subjectTokenToUuid,
    clearCache,
    forgetThing,
seedCache,
getThingByUuid,
  };

  return (
    <ThingContext.Provider value={value}>{children}</ThingContext.Provider>
  );
};

export const useThing = () => {
  const context = useContext(ThingContext);
  if (!context) {
    throw new Error("useThing must be used within a ThingProvider");
  }
  return context;
};
