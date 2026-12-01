import React, { useState, useEffect, useRef } from "react";
import KeyValueGrid from "./KeyValueGrid";
import PingDataGrid from "./PingDataGrid";
import { getWebJson } from "stack-js/src/util/database";
import { useLiveData } from "../util/LiveDataContext";
import LoadingIndicator from "./LoadingIndicator";

import { useSnapshot } from "../util/SnapshotContext";

/**
 * NowDataView - Fetch and display "Now" object data
 * @param {object} signal - Signal object with id and token
 * @param {object} nowData - Optional: Provide data directly instead of fetching
 * @param {array} collections - Which collections to display (e.g., ["transducers", "alarms"])
 * @param {object} unitsConfig - Units for specific keys per collection
 * @param {string|number} refreshInterval - Auto-refresh interval as string (e.g., "10s", "5m") or number in ms (0 = no auto-refresh)
 * @param {boolean} showMiniCharts - Whether to show mini sparkline charts on cards (default true)
 */
export default function NowDataView(props) {
  const {
    signal,
    nowData: providedNowData,
    collections = ["transducers", "alarms"],
    unitsConfig = {},
    onCardClick,
    //    refreshInterval = 0,
    showMiniCharts = true,
    userSubscription,
  } = props;

  const snapshotContext = useSnapshot(signal?.id, signal);
  const nowData = snapshotContext?.snapshot || null;
  const loading = snapshotContext?.loading || false;

  const lastUpdated = snapshotContext?.lastUpdated || null;
  const lastFetchTime = snapshotContext?.lastFetchTime || null;

  const [error, setError] = useState(null);
  const [, forceUpdate] = useState(0); // For updating live age display

  const { liveDataInterval: refreshInterval, isFetchingAllowed } = useLiveData(
    userSubscription?.subscriptionId
  );

  /**
   * Parse interval string to milliseconds
   * Examples: "10s" -> 10000, "5m" -> 300000, "1h" -> 3600000, "2d" -> 172800000
   * Returns 0 for "off", "0", or invalid strings
   */
  const parseIntervalToMs = (interval) => {
    if (typeof interval === "number") {
      return interval;
    }

    if (!interval || interval === "off" || interval === "0") {
      return 0;
    }

    const match = interval.match(/^(\d+(?:\.\d+)?)(s|m|h|d)$/);
    if (!match) {
      console.warn(`Invalid interval format: ${interval}`);
      return 0;
    }

    const value = parseFloat(match[1]);
    const unit = match[2];

    const multipliers = {
      s: 1000, // seconds
      m: 60 * 1000, // minutes
      h: 60 * 60 * 1000, // hours
      d: 24 * 60 * 60 * 1000, // days
    };

    return value * multipliers[unit];
  };

  const refreshIntervalMs = parseIntervalToMs(refreshInterval);

  const refetchRef = useRef(snapshotContext.refetch);
  useEffect(() => {
    refetchRef.current = snapshotContext.refetch;
  }, [snapshotContext.refetch]);

  useEffect(() => {
    if (!refreshIntervalMs || refreshIntervalMs <= 0) return;
    const intervalId = setInterval(() => {
      if (!isFetchingAllowed) return;
      refetchRef.current();
    }, refreshIntervalMs);
    return () => clearInterval(intervalId);
  }, [refreshIntervalMs, isFetchingAllowed]);

  useEffect(() => {
    if (!signal?.id || !signal?.token) return;
    snapshotContext.fetchSnapshot(signal);
  }, [signal?.id, signal?.token]);


  // Update live age display every second when in live mode
  useEffect(() => {
    if (!refreshIntervalMs || refreshIntervalMs <= 0 || !lastUpdated) {
      return;
    }

    const displayUpdateId = setInterval(() => {
      forceUpdate((n) => n + 1); // Force re-render to update "Live (Xs ago)"
    }, 1000);

    return () => clearInterval(displayUpdateId);
  }, [refreshIntervalMs, lastUpdated]);

  // Default units configuration for common transducer types
  const defaultUnits = {
    transducers: {
      VELX: "m/s",
      VELY: "m/s",
      VELZ: "m/s",
      ROLL: "°",
      PTCH: "°",
      YAW: "°",
      ACCX: "m/s²",
      ACCY: "m/s²",
      ACCZ: "m/s²",
      GYRX: "°/s",
      GYRY: "°/s",
      GYRZ: "°/s",
      MAGX: "µT",
      MAGY: "µT",
      MAGZ: "µT",
      DISX: "m",
      DISY: "m",
      DISZ: "m",
      PRSE: "hPa",
      TMPE: "°C",
      HMDE: "%",
      GASE: "Ω",
      AMP0: "A",
      AMP1: "A",
      VLT0: "V",
      VLT1: "V",
      CLB0: "cal",
      CLB1: "cal",
      RSSI: "dBm",
    },
    alarms: {},
    // Root-level sensor units
    _root: {
      temperature: "°C",
      humidity: "%",
      pressure: "hPa",
      altitude: "m",
    },
    ...unitsConfig,
  };

  const [isMobile, setIsMobile] = useState(window.innerWidth < 640);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 640);
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const containerStyle = {
    width: "100%",
    backgroundColor: "#fafafa",
    borderRadius: "8px",
    //    padding: "16px",
    //    marginBottom: "20px",
    padding: isMobile ? "8px" : "16px", // Less padding on mobile
    marginBottom: isMobile ? "12px" : "20px", // Less margin on mobile
  };

  const headerStyle = {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "16px",
    padding: "0 12px",
  };

  const titleStyle = {
    fontSize: "18px",
    fontWeight: "600",
    color: "#333",
  };

  const refreshButtonStyle = {
    padding: "6px 12px",
    backgroundColor: loading ? "#ccc" : "#2196F3",
    color: "#fff",
    border: "none",
    borderRadius: "4px",
    cursor: loading ? "not-allowed" : "pointer",
    fontSize: "12px",
    fontWeight: "500",
  };

  const lastUpdatedStyle = {
    fontSize: "11px",
    color: "#999",
    marginTop: "4px",
  };

  const metadataStyle = {
    //    padding: "12px",
    //    backgroundColor: "#fff",
    //    borderRadius: "8px",
    //    marginBottom: "16px",
    //    fontSize: "13px",
    //    color: "#666",
    //    display: "flex",
    //    flexWrap: "wrap",
    //    gap: "16px",
    padding: isMobile ? "8px" : "12px", // Less padding on mobile
    backgroundColor: "#fff",
    borderRadius: "8px",
    marginBottom: isMobile ? "12px" : "16px", // Less margin on mobile
    fontSize: "13px",
    color: "#666",
    display: "flex",
    flexWrap: "wrap",
    gap: isMobile ? "8px" : "16px", // Smaller gap on mobile
  };

  const metadataItemStyle = {
    display: "flex",
    gap: "8px",
  };

  const metadataKeyStyle = {
    fontWeight: "600",
  };

  if (loading && !nowData) {
    return (
      <div style={containerStyle}>
        <div style={{ textAlign: "center", color: "#999", padding: "40px" }}>
          <LoadingIndicator minHeight="100px" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={containerStyle}>
        <div style={{ textAlign: "center", color: "#d32f2f", padding: "20px" }}>
          <div style={{ marginBottom: "10px" }}>Error: {error}</div>
          {signal?.id && signal?.token && (
            <button
              onClick={() => snapshotContext.refetch()}
              style={refreshButtonStyle}
            >
              Retry
            </button>
          )}
        </div>
      </div>
    );
  }

  if (!nowData) {
    return (
      <div style={containerStyle}>
        <div style={{ textAlign: "center", color: "#999" }}>
          No data available
        </div>
      </div>
    );
  }

  return (
    <div style={containerStyle}>
      {/* Compact status line - just timestamp or live progress bar */}
      {/*NowDataView*/}
      {lastUpdated && (
        <div
          style={{
            ...lastUpdatedStyle,
            padding: "0 12px",
            marginBottom: "16px",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          {/*
NowDataView{' '}
{isFetchingAllowed ? "fetch ok" : "fetch not ok"}*/}
          {refreshIntervalMs > 0 && isFetchingAllowed ? (
            // Live mode: Show progress bar
            <>
              <span>Live</span>
              <div
                style={{
                  width: "50px",
                  height: "4px",
                  backgroundColor: "#e0e0e0",
                  borderRadius: "2px",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    height: "100%",
                    backgroundColor: "#999",
                    width: `${Math.max(
                      0,
                      100 -
                        ((Date.now() - lastUpdated.getTime()) /
                          refreshIntervalMs) *
                          100
                    )}%`,
                    transition: "width 0.1s linear",
                  }}
                />
              </div>
            </>
          ) : (
            // Not live: Show last updated timestamp
            `Last updated: ${lastUpdated.toLocaleTimeString()}`
          )}
        </div>
      )}
      {/* Metadata section */}
      {(nowData.wifi ||
        nowData.millis ||
        nowData.memory ||
        nowData._metadata) && (
        <div style={metadataStyle}>
          {false && nowData._metadata?.text && (
            <div style={metadataItemStyle}>
              <span style={metadataKeyStyle}>Signal:</span>
              <span>{nowData._metadata.text}</span>
            </div>
          )}
          {false && nowData._metadata?.runtime && (
            <div style={metadataItemStyle}>
              <span style={metadataKeyStyle}>Runtime:</span>
              <span>{nowData._metadata.runtime}</span>
            </div>
          )}
          {false && nowData._metadata?.period && (
            <div style={metadataItemStyle}>
              <span style={metadataKeyStyle}>Period:</span>
              <span>{nowData._metadata.period}s</span>
            </div>
          )}
          {nowData.wifi && (
            <div style={metadataItemStyle}>
              <span style={metadataKeyStyle}>WiFi:</span>
              <span>{nowData.wifi}</span>
            </div>
          )}
          {nowData.millis && (
            <div style={metadataItemStyle}>
              <span style={metadataKeyStyle}>Uptime:</span>
              <span>{(nowData.millis / 1000).toFixed(1)}s</span>
            </div>
          )}
          {nowData.memory && (
            <div style={metadataItemStyle}>
              <span style={metadataKeyStyle}>Memory:</span>
              <span>{(nowData.memory / 1024).toFixed(1)} KB</span>
            </div>
          )}
          {nowData.NTPT && (
            <div style={metadataItemStyle}>
              <span style={metadataKeyStyle}>Timestamp:</span>
              <span>{new Date(nowData.NTPT * 1000).toLocaleString()}</span>
            </div>
          )}
        </div>
      )}

      {/* Render root-level primitives first */}
      {(() => {
        const rootPrimitives = {};
        collections.forEach((key) => {
          const value = nowData[key];
          if (
            value !== undefined &&
            value !== null &&
            (typeof value === "string" || typeof value === "number")
          ) {
            rootPrimitives[key] = value;
          }
        });

        if (Object.keys(rootPrimitives).length > 0) {
          return (
            <KeyValueGrid
              key="_root_sensors"
              data={rootPrimitives}
              collectionName="Sensors"
              units={defaultUnits._root || {}}
              signalId={signal?.id}
              showMiniCharts={showMiniCharts}
              onCardClick={(key, value) => {
                if (onCardClick) {
                  onCardClick("_root", key, value);
                }
              }}
              subscriptionToken={signal?.token}
            />
          );
        }
        return null;
      })()}

      {/* Render each requested collection (skip primitives as they're handled above) */}
      {collections.map((collectionName) => {
        const collectionData = nowData[collectionName];

        if (!collectionData) {
          return null;
        }

if (collectionName === "_metadata") {
return null;
}

        // Skip primitives (already rendered above)
        if (
          typeof collectionData === "string" ||
          typeof collectionData === "number"
        ) {
          return null;
        }
        /*
        if (collectionName === "_Metadata") {
return null;
}
*/


        // Special handling for ping data (array format)
        if (collectionName === "ping" && Array.isArray(collectionData)) {
          return (
            <PingDataGrid
              key={collectionName}
              collectionName={collectionName}
              signalId={signal?.id}
              data={collectionData}
              onCardClick={(index, item) => {
                if (onCardClick) {
                  onCardClick(collectionName, index, item);
                }
              }}
            />
          );
        }

        // Regular key-value collections (objects)
        if (
          typeof collectionData === "object" &&
          !Array.isArray(collectionData)
        ) {
          return (
            <KeyValueGrid
              key={collectionName}
              data={collectionData}
              collectionName={collectionName}
              units={defaultUnits[collectionName] || {}}
              signalId={signal?.id}
              showMiniCharts={showMiniCharts}
              onCardClick={(key, value) => {
                if (onCardClick) {
                  onCardClick(collectionName, key, value);
                }
              }}
              subscriptionToken={signal?.token}
            />
          );
        }

        return null;
      })}
    </div>
  );
}
