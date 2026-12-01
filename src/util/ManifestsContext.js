import React, { createContext, useContext, useState, useCallback, useRef, useEffect } from "react";
import { getWebJson } from "stack-js/src/util/database";
import { useSubscriber } from "./SubscriberContext";

export const ManifestsContext = createContext();

export const useManifests = (signalId) => {
  const context = useContext(ManifestsContext);
  const { fetchManifest, getManifest, loadingStates, getTokenForId } = context;

  return {
    fetchManifest,
    getManifest,
    getTokenForId,
    loadingStates,
    loading: loadingStates[signalId] ?? false,
  };
};

export const ManifestsProvider = ({ children }) => {
  const [manifests, setManifests] = useState({});
  const [loadingStates, setLoadingStates] = useState({});
  const [errors, setErrors] = useState({});

  const { token: subscriberToken } = useSubscriber();

  // Refs for synchronous access
  const manifestsRef = useRef({});
  const fetchingRef = useRef(new Set());

  // Keep manifestsRef in sync
  useEffect(() => {
    manifestsRef.current = manifests;
  }, [manifests]);

  const fetchManifest = useCallback(
    async (uuid, token = null) => {
      if (!uuid) return null;

      const authToken = token || subscriberToken;
      if (!authToken) return null;

      // Synchronous checks via refs - no React batching issues
      if (manifestsRef.current[uuid] != null) {
        return manifestsRef.current[uuid];
      }
      if (fetchingRef.current.has(uuid)) {
        return null;
      }

      fetchingRef.current.add(uuid);
      setLoadingStates((prev) => ({ ...prev, [uuid]: true }));

      try {
        const url = `https://stackr.ca/snapshot/${uuid}/manifest.json`;
        console.log(`ManifestsContext: Fetching manifest from ${url}`);

        const result = await getWebJson(url, authToken);

        if (result && result.thing) {
          manifestsRef.current[uuid] = result;
          setManifests((prev) => ({ ...prev, [uuid]: result }));

          // Fetch child associations
          if (result.thing.associations?.length > 0) {
            result.thing.associations.forEach((associatedUuid) => {
              fetchManifest(associatedUuid, authToken);
            });
          }

          return result;
        } else {
          manifestsRef.current[uuid] = null;
          setManifests((prev) => ({ ...prev, [uuid]: null }));
          return null;
        }
      } catch (error) {
        console.error(`ManifestsContext: Error fetching manifest for ${uuid}`, error);
        setErrors((prev) => ({ ...prev, [uuid]: error }));
        manifestsRef.current[uuid] = null;
        setManifests((prev) => ({ ...prev, [uuid]: null }));
        return null;
      } finally {
        fetchingRef.current.delete(uuid);
        setLoadingStates((prev) => ({ ...prev, [uuid]: false }));
      }
    },
    [subscriberToken]
  );

  const getManifest = useCallback(
    (uuid) => manifests[uuid] ?? null,
    [manifests]
  );

  const getTokenForId = useCallback(
    (uuid) => {
      for (const manifest of Object.values(manifests)) {
        const tokens = manifest?.thing?.variables?.tokens;
        if (!tokens) continue;
        const match = tokens.find((t) => t.id === uuid);
        if (match?.accessToken) return match.accessToken;
      }
      return null;
    },
    [manifests]
  );

  const clearManifest = useCallback((uuid) => {
    manifestsRef.current[uuid] = undefined;
    fetchingRef.current.delete(uuid);
    setManifests((prev) => { const u = { ...prev }; delete u[uuid]; return u; });
    setErrors((prev) => { const u = { ...prev }; delete u[uuid]; return u; });
    setLoadingStates((prev) => { const u = { ...prev }; delete u[uuid]; return u; });
  }, []);

  const clearAllManifests = useCallback(() => {
    manifestsRef.current = {};
    fetchingRef.current.clear();
    setManifests({});
    setErrors({});
    setLoadingStates({});
  }, []);

  const fetchManifestWithAssociations = useCallback(
    async (uuid, token = null) => {
      const authToken = token || subscriberToken;
      if (!uuid || !authToken) return null;
      const manifest = await fetchManifest(uuid, authToken);
      if (!manifest?.thing?.associations) return manifest;
      await Promise.all(
        manifest.thing.associations.map((id) => fetchManifest(id, authToken))
      );
      return manifest;
    },
    [subscriberToken, fetchManifest]
  );

  const value = {
    manifests,
    loading: Object.values(loadingStates).some(Boolean),
    errors: Object.values(errors).filter(Boolean),
    loadingStates,
    fetchManifest,
    fetchManifestWithAssociations,
    clearManifest,
    clearAllManifests,
    getTokenForId,
    getManifest,
  };

  return (
    <ManifestsContext.Provider value={value}>
      {children}
    </ManifestsContext.Provider>
  );
};
