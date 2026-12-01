import React, { useState, useRef, useEffect, useMemo } from "react";
import MiniChart from "./MiniChart";
import { usePressInteraction } from "./../util/usePressInteraction";
import { useThings } from "./../util/ThingsContext";

import { useManifests } from "./../util/ManifestsContext";


import { getSensorId } from "./../util/sensors";

//import { parsePeriod } from "stack-js/src/util/dateline.js";
import { convertToMilliseconds, parsePeriod } from "stack-js/src/util/time.js";


/**
 * KeyValueCard - Display a single key-value pair with potential for future charting
 * @param {string} itemKey - The key (e.g., "VELX", "100")
 * @param {any} value - The value (number, string, etc.)
 * @param {string} unit - Optional unit for display (e.g., "°C", "V")
 * @param {function} onClick - Optional click handler for expanding/charting
 * @param {boolean} expanded - Whether the card is in expanded state
 * @param {string} signalId - Signal ID for fetching mini chart data
 * @param {string} collection - Collection name for mini chart
 * @param {boolean} showMiniChart - Whether to show the mini chart (default true)
 */

const KeyValueCard = React.forwardRef((props, forwardedRef) => {
  const {
    itemKey,
    value,
    unit = "",
    onClick,
    onShortPress,
    expanded = false,
    signalId: signalUuid,
    collection,
    showMiniChart = true,
    style = {},
  } = props;


  const { getManifest } = useManifests(signalUuid);

const manifest = getManifest(signalUuid) 
//const timeWindow = manifest?.thing?.text?.split("-").pop();


const rawTimeWindow = manifest?.thing?.text?.split("-").pop();
const timeWindow = rawTimeWindow?.match(/^\d+\.?\d*[smhdy]$/) ? rawTimeWindow : "1d";

const timeWindowMs = timeWindow ? convertToMilliseconds(timeWindow) : 86400000;
const miniChartTimestep = timeWindowMs < 3600000 ? "1m" 
  : timeWindowMs < 86400000 ? "5m" 
  : "30m";	


  //alert(signalId)
  // signalId here is actually the signalUuid (e.g., "56f2dbb4-fde9-4f5c-89cf-35fb19494b8e")
  const { filteredThings } = useThings(signalUuid);

  const [isHovered, setIsHovered] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const cardRef = useRef(null);

  // Merge internal ref with forwarded ref
  const setRefs = (element) => {
    cardRef.current = element;
    if (forwardedRef) {
      if (typeof forwardedRef === "function") {
        forwardedRef(element);
      } else {
        forwardedRef.current = element;
      }
    }
  };

  // Build the expected full signalId: signalUuid-collection-itemKey
  const signalId = getSensorId(signalUuid, collection, itemKey);

  const hasActiveAlert = useMemo(() => {
    if (!filteredThings || filteredThings.length === 0) return false;

    // Build the expected full signalId: signalUuid-collection-itemKey
    //    const fullSignalId = `${signalId}-${collection}-${itemKey}`;

    // Filter alerts for this specific item
    const itemAlerts = filteredThings.filter((thing) => {
      const thingSignalId = thing?.variables?.signal?.signalId;
      if (!thingSignalId) {
        console.warn("KeyValueCard: Alert missing signal.signalId", thing);
        return false;
      }
      return thingSignalId === signalId;
    });

    if (itemAlerts.length === 0) return false;

    // Sort by createdAt and get the most recent
    const sortedAlerts = [...itemAlerts].sort(
      (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
    );
    const latestAlert = sortedAlerts[sortedAlerts.length - 1];

    const reason = latestAlert?.variables?.condition?.reason;
    if (!reason) {
      console.warn("KeyValueCard: Alert missing condition.reason", latestAlert);
      return false;
    }

    // Active if NOT resolved
    //    return reason !== "condition_resolved";

    // Active if NOT resolved
    if (reason === "condition_resolved") return false;

    // NEW: Check if the alert type is actually enabled
    const alertConfig = latestAlert?.variables?.alert;
    if (!alertConfig) return false;


return true;

//    return Object.values(alertConfig).some(
//      (config) => typeof config === "object" && config?.enabled === true
//    );


  }, [filteredThings, signalId, collection, itemKey]);

  const [cardWidth, setCardWidth] = useState(0);

  const pressInteraction = usePressInteraction({
    onShortPress: onShortPress || (() => {}),
    onLongPress: onClick || (() => {}), // onClick becomes long press for AlertManager
    longPressDuration: 500,
  });

  // Measure card width
  useEffect(() => {
    if (!cardRef.current) return;

    const resizeObserver = new ResizeObserver((entries) => {
      for (let entry of entries) {
        setCardWidth(entry.contentRect.width);
      }
    });

    resizeObserver.observe(cardRef.current);

    return () => resizeObserver.disconnect();
  }, []);

  // Determine chart size based on card width
  const getChartSize = () => {
    if (cardWidth < 140) return "small";
    if (cardWidth < 180) return "normal";
    return "large";
  };

  // Intersection Observer for lazy loading
  useEffect(() => {
    if (!cardRef.current) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsVisible(true);
          }
        });
      },
      {
        rootMargin: "50px", // Start loading 50px before visible
        threshold: 0.1,
      }
    );

    observer.observe(cardRef.current);

    return () => {
      if (cardRef.current) {
        observer.unobserve(cardRef.current);
      }
    };
  }, []);

  // Determine if value indicates an error/warning state
  const isError = typeof value === "string" && value.includes("NOT OK");
  const isOk = typeof value === "string" && value.includes("OK") && !isError;

  // Format the value for display
  const formatValue = (val) => {
    if (typeof val === "number") {
      // Format numbers with appropriate precision
      return val % 1 === 0 ? val : val.toFixed(2);
    }
    return String(val);
  };

  const cardStyle = {
    position: "relative", // For absolute positioning of mini chart
    padding: "12px",
    backgroundColor: isError
      ? "#ffebee"
      : isOk
      ? "#e8f5e9"
      : expanded
      ? "#e3f2fd"
      : "#f5f5f5",
    //    border: `1px solid ${isError ? "#ef5350" : isOk ? "#66bb6a" : expanded ? "#2196F3" : "#ddd"}`,
    border: hasActiveAlert
      ? "4px solid #f44336" // Red border for active alert
      : `1px solid ${
          isError ? "#ef5350" : isOk ? "#66bb6a" : expanded ? "#2196F3" : "#ddd"
        }`,
    borderRadius: "8px",
    cursor: onClick ? "pointer" : "default",
    //   transition: "all 0.2s",
    transition: pressInteraction.isPressing ? "none" : "all 0.2s",
    boxShadow: isHovered
      ? "0 2px 8px rgba(0,0,0,0.1)"
      : "0 1px 3px rgba(0,0,0,0.05)",
    transform: isHovered ? "translateY(-2px)" : "translateY(0)",
    background: pressInteraction.getBackgroundStyle(
      isError
        ? "rgba(239, 83, 80, 0.2)"
        : isOk
        ? "rgba(102, 187, 106, 0.2)"
        : "rgba(33, 150, 243, 0.2)"
    ),
    userSelect: "none",
    WebkitUserSelect: "none",
    WebkitTouchCallout: "none",
    ...style,
  };

  const keyStyle = {
    fontSize: "11px",
    fontWeight: "600",
    color: "#666",
    marginBottom: "4px",
    textTransform: "uppercase",
    letterSpacing: "0.5px",
    whiteSpace: "nowrap", // Prevents wrapping
    overflow: "hidden", // Hides overflow
    textOverflow: "ellipsis", // Shows ... for overflow
  };

  const valueContainerStyle = {
    display: "flex",
    alignItems: "baseline",
    gap: "4px",
    minWidth: 0, // Allow flex children to shrink
    overflow: "hidden", // Prevent overflow
  };

  const oldvalueStyle = {
    fontSize: "18px",
    fontWeight: "700",
    color: isError ? "#d32f2f" : isOk ? "#388e3c" : "#333",
    wordBreak: "break-word",
    //  wordBreak: "normal",           // Changed from "break-word"
    //  overflowWrap: "break-word",    // Added - breaks only at word boundaries
    //  hyphens: "none",               // Added - prevents hyphenation
    //  whiteSpace: "nowrap",          // Prevents wrapping
    //  overflow: "hidden",            // Hides overflow
    textOverflow: "ellipsis", // Shows ... for overflow
  };

  const valueStyle = {
    fontSize: "18px",
    fontWeight: "700",
    color: isError ? "#d32f2f" : isOk ? "#388e3c" : "#333",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
    flexShrink: 1, // Allow value to shrink first
    minWidth: 0,
  };

  const oldunitStyle = {
    fontSize: "12px",
    fontWeight: "400",
    color: "#999",
    marginLeft: "4px",
  };

  const unitStyle = {
    fontSize: cardWidth < 140 ? "10px" : "12px", // Smaller on narrow cards
    fontWeight: "400",
    color: "#999",
    whiteSpace: "nowrap", // No wrapping
    overflow: "hidden", // Hide overflow
    textOverflow: "ellipsis", // Show ... if too long
    flexShrink: 0, // Try not to shrink, but will truncate if needed
    maxWidth: "40%", // Limit unit to 40% of available space as fallback
  };

  return (
    <div
      ref={setRefs}
      style={cardStyle}
      //    onClick={onClick}
      {...pressInteraction.handlers}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/*<pre>{hasActiveAlert ? "alert" : "no alert"}</pre>*/}
      <div style={keyStyle}>{itemKey}</div>
      <div style={valueContainerStyle}>
        {/*{formatValue(value)}*/}
        <div style={valueStyle}>{formatValue(value)}</div>
        {unit && <span style={unitStyle}>{unit}</span>}
      </div>
      {/* Render mini chart only when visible and we have the necessary data */}
      {isVisible && signalUuid && collection && (
        <MiniChart
          signalId={signalUuid}
          collection={collection}
          itemKey={itemKey}
          timestep={miniChartTimestep}
timeWindow={timeWindow}
          enabled={showMiniChart}
          maxAgeDays={14}
          size={getChartSize()} // Add this
        />
      )}
    </div>
  );
});

KeyValueCard.displayName = "KeyValueCard";

export default KeyValueCard;
