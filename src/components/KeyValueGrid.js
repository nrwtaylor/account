import React, { useState, useEffect } from "react";
import KeyValueCard from "./KeyValueCard";
import HistoryChart from "./HistoryChart";
import HistoryText from "./HistoryText";

import ThingBug from "./ThingBug";

import { usePressInteraction } from "./../util/usePressInteraction";

import { useThingBug } from "../util/ThingBugContext"; // adjust path

import { useManifests } from "./../util/ManifestsContext";
import { convertToMilliseconds, parsePeriod } from "stack-js/src/util/time.js";


/**
 * KeyValueGrid - Responsive grid display for key-value pairs with inline history charts
 * @param {object} data - Object containing key-value pairs
 * @param {string} collectionName - Name of the collection (transducers, alarms, etc.)
 * @param {object} units - Optional mapping of keys to units (e.g., {TMPE: "°C", VLT0: "V"})
 * @param {function} onCardClick - Optional handler when a card is clicked (key, value) => {}
 * @param {string} signalId - Signal UUID for fetching history
 * @param {string} subscriptionToken - Subscription token for fetching thing UUID
 * @param {string} defaultTimestep - Default timestep for history (e.g., "10m")
 * @param {boolean} showMiniCharts - Whether to show mini charts on cards (default true)
 */
export default function KeyValueGrid(props) {
  const {
    data,
    collectionName,
    units = {},
    onCardClick,
    signalId,
    subscriptionToken,
    defaultTimestep = "10m",
    showMiniCharts = true,
  } = props;

  const { openThingBugForGrid, closeThingBug, isThingBugOpen } = useThingBug();

  const [columns, setColumns] = useState(2);
  //  const [expandedKey, setExpandedKey] = useState(null);
  // Calculate expandedKey from context

  const [selectedTimestep, setSelectedTimestep] = useState(defaultTimestep);

  //const [thingBugKey, setThingBugKey] = useState(null);  // ADD THIS - for ThingBug
  //const [historyChartKey, setHistoryChartKey] = useState(null);  // ADD THIS

  const [showHistoryChart, setShowHistoryChart] = useState(false); // ADD THIS - local toggle
  const [showThingBug, setShowThingBug] = useState(false); // ADD THIS - local toggle



  const { getManifest } = useManifests(signalId);

const manifest = getManifest(signalId) 
//const timeWindow = manifest?.thing?.text?.split("-").pop();


const rawTimeWindow = manifest?.thing?.text?.split("-").pop();
const timeWindow = rawTimeWindow?.match(/^\d+\.?\d*[smhdy]$/) ? rawTimeWindow : "1d";

const timeWindowMs = timeWindow ? convertToMilliseconds(timeWindow) : 86400000;
const miniChartTimestep = timeWindowMs < 3600000 ? "1m" 
  : timeWindowMs < 86400000 ? "5m" 
  : "30m";      




  const cardRefs = React.useRef({}); // Add this

  const timesteps = [
    { milliseconds: 60000, text: "1m" },
    { milliseconds: 120000, text: "2m" },
    { milliseconds: 180000, text: "3m" },
    { milliseconds: 300000, text: "5m" },
    { milliseconds: 600000, text: "10m" },
    { milliseconds: 900000, text: "15m" },
    { milliseconds: 1200000, text: "20m" },
    { milliseconds: 1800000, text: "30m" },
    { milliseconds: 3600000, text: "1h" },
  ];

useEffect(() => {
  console.log("KeyVaueGrid MOUNTED");
  return () => console.log("KeyValueGrid UNMOUNTED");
}, []);

  // Calculate columns based on window width
  useEffect(() => {
    const calculateColumns = () => {
      const width = window.innerWidth;
      if (width < 640) return 2; // Mobile: 2 columns
      if (width < 1024) return 3; // Tablet: 3 columns
      if (width < 1280) return 4; // Small desktop: 4 columns
      if (width < 1536) return 5; // Desktop: 5 columns
      return 6; // Large desktop: 6 columns
    };

    setColumns(calculateColumns());

    const handleResize = () => {
      setColumns(calculateColumns());
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  if (!data || typeof data !== "object") {
    return (
      <div style={{ padding: "20px", color: "#999", textAlign: "center" }}>
        No {collectionName} data available
      </div>
    );
  }

  const entries = Object.entries(data);

  if (entries.length === 0) {
    return (
      <div style={{ padding: "20px", color: "#999", textAlign: "center" }}>
        No {collectionName} entries
      </div>
    );
  }

  const expandedKey =
    entries.find(([key]) => isThingBugOpen(signalId, key))?.[0] || null;

  // Calculate which key has HistoryChart open
  //const historyChartKey = entries.find(([key]) => isThingBugOpen(signalId, key))?.[0] || null;

  // Use historyChartKey for grid layout expansion
  //const expandedKey = historyChartKey;

  const handleShortPress = (key, value) => {
    const clickedCard = cardRefs.current[key];
    const wasOpen = isThingBugOpen(signalId, key);

    if (clickedCard) {
      const cardTop = clickedCard.getBoundingClientRect().top + window.scrollY;

      if (wasOpen && showHistoryChart) {
        // HistoryChart is open, close everything
        closeThingBug();
        setShowHistoryChart(false);
        setShowThingBug(false);
      } else if (wasOpen && showThingBug) {
        // ThingBug is open, close everything
        closeThingBug();
        setShowHistoryChart(false);
        setShowThingBug(false);
      } else {
        // Open HistoryChart, close ThingBug
        openThingBugForGrid(signalId, key);
        setShowHistoryChart(true);
        setShowThingBug(false);
      }

      // Restore scroll position
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          const newCardTop =
            clickedCard.getBoundingClientRect().top + window.scrollY;
          const scrollAdjustment = newCardTop - cardTop;
          window.scrollTo(0, window.scrollY + scrollAdjustment);
        });
      });
    } else {
      if (wasOpen && showHistoryChart) {
        closeThingBug();
        setShowHistoryChart(false);
        setShowThingBug(false);
      } else if (wasOpen && showThingBug) {
        closeThingBug();
        setShowHistoryChart(false);
        setShowThingBug(false);
      } else {
        openThingBugForGrid(signalId, key);
        setShowHistoryChart(true);
        setShowThingBug(false);
      }
    }

    if (onCardClick) {
      onCardClick(key, value);
    }
  };

  const handleLongPress = (key, value) => {
    const clickedCard = cardRefs.current[key];
    const wasOpen = isThingBugOpen(signalId, key);

    if (clickedCard) {
      const cardTop = clickedCard.getBoundingClientRect().top + window.scrollY;

      // Long press always opens ThingBug (closes HistoryChart if open)
      if (!wasOpen) {
        openThingBugForGrid(signalId, key);
      }
      setShowThingBug(true);
      setShowHistoryChart(false);

      // Restore scroll position
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          const newCardTop =
            clickedCard.getBoundingClientRect().top + window.scrollY;
          const scrollAdjustment = newCardTop - cardTop;
          window.scrollTo(0, window.scrollY + scrollAdjustment);
        });
      });
    } else {
      if (!wasOpen) {
        openThingBugForGrid(signalId, key);
      }
      setShowThingBug(true);
      setShowHistoryChart(false);
    }
  };


  // Find the index of the expanded card
  const expandedIndex = expandedKey
    ? entries.findIndex(([key]) => key === expandedKey)
    : -1;

  // Split entries into before and after expanded card
  const entriesBeforeExpanded =
    expandedIndex >= 0
      ? entries.slice(0, expandedIndex + 1) // Include the expanded card
      : entries;

  const entriesAfterExpanded =
    expandedIndex >= 0 ? entries.slice(expandedIndex + 1) : [];

  const gridStyle = {
    display: "grid",
    //    gridTemplateColumns: `repeat(${columns}, 1fr)`,
    gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, // Changed from just 1fr
    //    gap: "12px",
    gap: columns <= 2 ? "8px" : "12px", // Smaller gap on mobile
    //    padding: "12px",
    padding: columns <= 2 ? "8px" : "12px", // Less padding on mobile
  };

  const headerStyle = {
    fontSize: "16px",
    fontWeight: "600",
    color: "#333",
    marginBottom: "12px",
    paddingLeft: "12px",
    textTransform: "capitalize",
  };

  const fullWidthContainerStyle = {
    padding: "0 6px",
    marginBottom: "12px",
  };

  return (
    <div>
      <div style={headerStyle}>
        {collectionName} ({entries.length})
      </div>

      {/* First grid: all cards up to and including the expanded one */}
      <div style={gridStyle}>
        {entriesBeforeExpanded.map(([key, value]) => (
          <KeyValueCard
            ref={(el) => (cardRefs.current[key] = el)}
            key={key}
            itemKey={key}
            value={value}
            unit={units[key] || ""}
            expanded={expandedKey === key}
            signalId={signalId}
            collection={collectionName}
            showMiniChart={showMiniCharts}
            //          onClick={() => handleCardClick(key, value)}
            onShortPress={() => handleShortPress(key, value)}
            onClick={() => handleLongPress(key, value)}
          />
        ))}
      </div>
      {/* Full-width ThingBug and HistoryChart (only when expanded) */}

      {expandedKey && (
        <div style={fullWidthContainerStyle} data-expanded-content>
          {showThingBug && (
            <div style={fullWidthContainerStyle}>
              <ThingBug
                uuid={signalId}
                signalId={signalId}
                collection={collectionName}
                itemKey={expandedKey}
                subscriptionToken={subscriptionToken}
                onClose={() => {
                  setShowThingBug(false);
                  // If HistoryChart is also closed, close the context too
                  if (!showHistoryChart) {
                    closeThingBug();
                  }
                }}
              />
            </div>
          )}
{/*
          {showHistoryChart && (
            <HistoryChart
              signalId={signalId}
              collection={collectionName}
              itemKey={expandedKey}
              timestep={"1m"}
              unit={units[expandedKey] || ""}
              onClose={() => {
                setShowHistoryChart(false);
                // If ThingBug is also closed, close the context too
                if (!showThingBug) {
                  closeThingBug();
                }
              }}
              maxAgeDays={30}
            />
          )}
*/}
{showHistoryChart && (
  typeof data[expandedKey] === 'string' && isNaN(Number(data[expandedKey])) ? (
    <HistoryText
      signalId={signalId}
      collection={collectionName}
      itemKey={expandedKey}
      timestep={"1m"}
      numLines={10}
      onClose={() => {
        setShowHistoryChart(false);
        if (!showThingBug) closeThingBug();
      }}
      maxAgeDays={30}
    />
  ) : (
    <HistoryChart
      signalId={signalId}
      collection={collectionName}
      itemKey={expandedKey}
      timestep={'1m'}
timeWindow={timeWindow}
      unit={units[expandedKey] || ""}
      onClose={() => {
        setShowHistoryChart(false);
        if (!showThingBug) closeThingBug();
      }}
      maxAgeDays={30}
    />
  )
)}

        </div>
      )}

      {/* Second grid: cards after the expanded one */}
      {/* 
     {entriesAfterExpanded.length > 0 && (
        <div style={gridStyle}>
          {entriesAfterExpanded.map(([key, value]) => (
            <KeyValueCard
              ref={(el) => cardRefs.current[key] = el}
              key={key}
              itemKey={key}
              value={value}
              unit={units[key] || ""}
              expanded={false}
              signalId={signalId}
              collection={collectionName}
              showMiniChart={showMiniCharts}
              onClick={() => handleCardClick(key, value)}
            />
          ))}
        </div>
      )}
*/}

      {/* Second grid: cards after the expanded one */}
      {entriesAfterExpanded.length > 0 && (
        <div style={gridStyle}>
          {/* Add invisible spacers to maintain column alignment */}
          {Array.from({ length: (expandedIndex + 1) % columns }).map((_, i) => (
            <div key={`spacer-${i}`} style={{ visibility: "hidden" }} />
          ))}

          {entriesAfterExpanded.map(([key, value]) => (
            <KeyValueCard
              ref={(el) => (cardRefs.current[key] = el)}
              key={key}
              itemKey={key}
              value={value}
              unit={units[key] || ""}
              expanded={false}
              signalId={signalId}
              collection={collectionName}
              showMiniChart={showMiniCharts}
              //        onClick={() => handleCardClick(key, value)}
              onShortPress={() => handleShortPress(key, value)}
              onClick={() => handleLongPress(key, value)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
