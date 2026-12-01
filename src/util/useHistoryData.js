// useHistoryData.js
import { useState, useEffect, useCallback, useRef } from "react";

export function useHistoryData({ signalId, collection, itemKey, timestep, maxAgeDays, isFetchingAllowed }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const buildUrl = (ageDays, ts) => {
    const collectionPart = collection === "Sensors" ? "" : `${collection}-`;
    return `https://stackr.ca/history/${signalId}-snapshot-${collectionPart}${itemKey.toLowerCase()}-${ts}-maxage-${ageDays}d.json`;
  };

  const fetchFull = useCallback(async () => {
    if (!signalId || !collection || !itemKey) return;
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(buildUrl(maxAgeDays, timestep));

console.log("useHistoryData response", response);

      if (!response.ok) { setLoading(false); return; }
      const json = await response.json();
      if (json.thingReport?.history) setData(json.thingReport.history);
      else setError("Invalid data format");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [signalId, collection, itemKey, timestep, maxAgeDays]);

  const fetchRecent = useCallback(async () => {
    if (!signalId || !collection || !itemKey || !data) return;
    try {
      // Fetch 1 day at same timestep to get latest points
      const response = await fetch(buildUrl(1, timestep));
      if (!response.ok) return;
      const json = await response.json();
      if (!json.thingReport?.history) return;

      const newPoints = json.thingReport.history;
      
      // Merge — deduplicate by eventAt
      setData(prev => {
        if (!prev) return newPoints;
        const existingTimes = new Set(prev.map(d => d.eventAt));
        const fresh = newPoints.filter(d => !existingTimes.has(d.eventAt));
        return fresh.length > 0 ? [...prev, ...fresh] : prev;
      });
    } catch (err) {
      console.error("fetchRecent error", err);
    }
  }, [signalId, collection, itemKey, timestep, data]);

  // Full fetch on mount or parameter change
  useEffect(() => {
    fetchFull();
  }, [fetchFull]);

  // Live refresh — recent only
  useEffect(() => {
    if (!isFetchingAllowed || !data) return;
    fetchRecent();
  }, [isFetchingAllowed]);

  return { data, loading, error };
}
