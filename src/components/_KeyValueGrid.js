import React, { useState, useEffect } from "react";
import KeyValueCard from "./KeyValueCard";
import HistoryChart from "./HistoryChart";
import ThingBug from "./ThingBug";

import { usePressInteraction } from "./../util/usePressInteraction";

import { useThingBug } from "../util/ThingBugContext"; // adjust path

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

  const derp9handleCardClick = (key, value) => {
    const clickedCard = cardRefs.current[key];
    const wasOpen = isThingBugOpen(signalId, key);

    if (clickedCard) {
      const cardTop = clickedCard.getBoundingClientRect().top + window.scrollY;

      // Update state first
      if (wasOpen) {
        closeThingBug();
      } else {
        openThingBugForGrid(signalId, key);
      }

      // Wait for render, then adjust scroll
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          const newCardTop =
            clickedCard.getBoundingClientRect().top + window.scrollY;
          const scrollAdjustment = newCardTop - cardTop;
          window.scrollTo(0, window.scrollY + scrollAdjustment);
        });
      });
    } else {
      if (wasOpen) {
        closeThingBug();
      } else {
        openThingBugForGrid(signalId, key);
      }
    }

    if (onCardClick) {
      onCardClick(key, value);
    }
  };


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
        const newCardTop = clickedCard.getBoundingClientRect().top + window.scrollY;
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
        const newCardTop = clickedCard.getBoundingClientRect().top + window.scrollY;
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


const derphandleShortPress = (key, value) => {
  const clickedCard = cardRefs.current[key];
  const wasOpen = isThingBugOpen(signalId, key);
  
  if (clickedCard) {
    const cardTop = clickedCard.getBoundingClientRect().top + window.scrollY;
    
    // Short click always closes everything
    if (wasOpen) {
      closeThingBug();
      setShowHistoryChart(false);
      setShowThingBug(false);
    } else {
      // Nothing open, open HistoryChart
      openThingBugForGrid(signalId, key);
      setShowHistoryChart(true);
      setShowThingBug(false);
    }
    
    // Restore scroll position
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const newCardTop = clickedCard.getBoundingClientRect().top + window.scrollY;
        const scrollAdjustment = newCardTop - cardTop;
        window.scrollTo(0, window.scrollY + scrollAdjustment);
      });
    });
  } else {
    if (wasOpen) {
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





const derphandleLongPress = (key, value) => {
  const clickedCard = cardRefs.current[key];
  const wasOpen = isThingBugOpen(signalId, key);
  
  if (clickedCard) {
    const cardTop = clickedCard.getBoundingClientRect().top + window.scrollY;
    
    if (wasOpen) {
      // Already open, toggle ThingBug
      setShowThingBug(!showThingBug);
    } else {
      // Nothing open, open with ThingBug
      openThingBugForGrid(signalId, key);
      setShowThingBug(true);
      setShowHistoryChart(false);
    }
    
    // Restore scroll position
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const newCardTop = clickedCard.getBoundingClientRect().top + window.scrollY;
        const scrollAdjustment = newCardTop - cardTop;
        window.scrollTo(0, window.scrollY + scrollAdjustment);
      });
    });
  } else {
    if (wasOpen) {
      setShowThingBug(!showThingBug);
    } else {
      openThingBugForGrid(signalId, key);
      setShowThingBug(true);
      setShowHistoryChart(false);
    }
  }
};


  const derpyhandleLongPress = (key, value) => {
    const clickedCard = cardRefs.current[key];
    const wasOpen = isThingBugOpen(signalId, key);

    if (clickedCard) {
      const cardTop = clickedCard.getBoundingClientRect().top + window.scrollY;

      // Toggle via context (ensures only one open globally)
      if (wasOpen) {
        closeThingBug();
        setShowThingBug(false); // Close locally too
      } else {
        openThingBugForGrid(signalId, key);
        setShowThingBug(true); // Show ThingBug
        setShowHistoryChart(false); // Hide HistoryChart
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
      if (wasOpen) {
        closeThingBug();
        setShowThingBug(false);
      } else {
        openThingBugForGrid(signalId, key);
        setShowThingBug(true);
        setShowHistoryChart(false);
      }
    }
  };

  const derp9handleLongPress = (key, value) => {
    const clickedCard = cardRefs.current[key];
    const wasOpen = thingBugKey === key;

    if (clickedCard) {
      const cardTop = clickedCard.getBoundingClientRect().top + window.scrollY;

      // Toggle ThingBug
      if (wasOpen) {
        setThingBugKey(null);
      } else {
        setThingBugKey(key);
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
      if (wasOpen) {
        setThingBugKey(null);
      } else {
        setThingBugKey(key);
      }
    }
  };

  const derp111111handleCardClick = (key, value) => {
    // Get the position of the clicked card
    const clickedCard = cardRefs.current[key];
    if (clickedCard) {
      const cardTop = clickedCard.getBoundingClientRect().top + window.scrollY;

      if (isThingBugOpen(signalId, key)) {
        closeThingBug();
      } else {
        openThingBugForGrid(signalId, key);
      }

      // After state updates, restore the card to its original screen position
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          const newCardTop =
            clickedCard.getBoundingClientRect().top + window.scrollY;
          const scrollAdjustment = newCardTop - cardTop;
          window.scrollTo(0, window.scrollY + scrollAdjustment);
        });
      });
    } else {
      if (isThingBugOpen(signalId, key)) {
        closeThingBug();
      } else {
        openThingBugForGrid(signalId, key);
      }
    }

    if (onCardClick) {
      onCardClick(key, value);
    }
  };

  const derpflerphandleCardClick = (key, value) => {
    // Get the position of the clicked card
    const clickedCard = cardRefs.current[key];
    if (clickedCard) {
      const cardTop = clickedCard.getBoundingClientRect().top + window.scrollY;

      if (expandedKey === key) {
        setExpandedKey(null);
      } else {
        setExpandedKey(key);
      }

      // After state updates, restore the card to its original screen position
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          const newCardTop =
            clickedCard.getBoundingClientRect().top + window.scrollY;
          const scrollAdjustment = newCardTop - cardTop;
          window.scrollTo(0, window.scrollY + scrollAdjustment);
        });
      });
    } else {
      if (expandedKey === key) {
        setExpandedKey(null);
      } else {
        setExpandedKey(key);
      }
    }

    if (isThingBugOpen(signalId, key)) {
      closeThingBug();
    } else {
      openThingBugForGrid(signalId, key);
    }

    if (onCardClick) {
      onCardClick(key, value);
    }
  };

  const derp111handleCardClick = (key, value) => {
    // Save current scroll position and expanded content height
    const scrollY = window.scrollY;
    let expandedContentHeight = 0;

    // If there's currently an expanded card, measure its content height
    if (expandedKey && expandedKey !== key) {
      // Find the expanded content element (you may need to add an ID or ref)
      const expandedContent = document.querySelector("[data-expanded-content]");
      if (expandedContent) {
        expandedContentHeight = expandedContent.offsetHeight;
      }

      // Calculate if the clicked card is after the currently expanded one
      const currentExpandedIndex = entries.findIndex(
        ([k]) => k === expandedKey
      );
      const newExpandedIndex = entries.findIndex(([k]) => k === key);

      if (newExpandedIndex > currentExpandedIndex) {
        // Clicking a card below the current expanded content
        // Adjust scroll to compensate for removed height
        requestAnimationFrame(() => {
          window.scrollTo(0, scrollY - expandedContentHeight);
        });
      } else {
        // Clicking a card above, just maintain position
        requestAnimationFrame(() => {
          window.scrollTo(0, scrollY);
        });
      }
    } else {
      // No previous expansion or collapsing, just maintain scroll
      requestAnimationFrame(() => {
        window.scrollTo(0, scrollY);
      });
    }

    if (expandedKey === key) {
      setExpandedKey(null);
    } else {
      setExpandedKey(key);
    }

    if (onCardClick) {
      onCardClick(key, value);
    }
  };

  const derphandleCardClick = (key, value) => {
    // Save current scroll position
    const scrollY = window.scrollY;
    let expandedContentHeight = 0;

    if (expandedKey === key) {
      // Collapse if already expanded
      setExpandedKey(null);
    } else {
      // Expand this card
      setExpandedKey(key);
    }

    // Restore scroll position after React renders
    requestAnimationFrame(() => {
      window.scrollTo(0, scrollY);
    });

    if (onCardClick) {
      onCardClick(key, value);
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
