import React, { useState, useEffect } from "react";
import PingCard from "./PingCard";
import PingHistoryChart from "./PingHistoryChart";

/**
 * PingDataGrid - Display ping/network test data in a responsive grid
 * @param {array} data - Array of ping objects with host, data, and refreshedAt
 * @param {string} signalId - Signal UUID for fetching history
 * @param {function} onCardClick - Optional handler when a card is clicked (index, item) => {}
 */
export default function PingDataGrid(props) {
  const { data, collectionName, signalId, onCardClick } = props;
  

  const [columns, setColumns] = useState(2);
  const [expandedHost, setExpandedHost] = useState(null);

  // Calculate columns based on window width
  useEffect(() => {
    const calculateColumns = () => {
      const width = window.innerWidth;
      if (width < 640) return 1;      // Mobile: 1 column
      if (width < 1024) return 2;     // Tablet: 2 columns
      if (width < 1280) return 3;     // Small desktop: 3 columns
      return 3;                       // Large desktop: 3 columns (ping cards are wider)
    };

    setColumns(calculateColumns());

    const handleResize = () => {
      setColumns(calculateColumns());
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  if (!data || !Array.isArray(data)) {
    return (
      <div style={{ padding: "20px", color: "#999", textAlign: "center" }}>
        No ping data available
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div style={{ padding: "20px", color: "#999", textAlign: "center" }}>
        No ping entries
      </div>
    );
  }

  const handleCardClick = (index, item) => {
//alert(JSON.stringify(item, null, 2) + " " + signalId + " " + collectionName)
    if (expandedHost === item.host) {
      // Collapse if already expanded
      setExpandedHost(null);
    } else {
      // Expand this card
//      setExpandedHost(item.host);
//setExpandedHost(item.host.replace(/\./g, '-'));
setExpandedHost(item.host);


    }

    if (onCardClick) {
      onCardClick(index, item);
    }
  };

  // Find the index of the expanded card
  const expandedIndex = expandedHost 
    ? data.findIndex(item => item.host === expandedHost)
    : -1;

  // Split entries into before and after expanded card
  const entriesBeforeExpanded = expandedIndex >= 0 
    ? data.slice(0, expandedIndex + 1) // Include the expanded card
    : data;
  
  const entriesAfterExpanded = expandedIndex >= 0 
    ? data.slice(expandedIndex + 1)
    : [];

  const gridStyle = {
    display: "grid",
    gridTemplateColumns: `repeat(${columns}, 1fr)`,
    gap: "12px",
    padding: "12px",
  };

  const headerStyle = {
    fontSize: "16px",
    fontWeight: "600",
    color: "#333",
    marginBottom: "12px",
    paddingLeft: "12px",
  };

  const fullWidthContainerStyle = {
    padding: "0 12px",
    marginBottom: "12px",
  };

  return (
    <div>
      <div style={headerStyle}>
        Network Status ({data.length} hosts)
      </div>

      {/* First grid: all cards up to and including the expanded one */}
      <div style={gridStyle}>
        {entriesBeforeExpanded.map((item, index) => (
          <PingCard
            key={`${item.host}-${index}`}
            host={item.host}
            data={item.data}
            refreshedAt={item.refreshedAt}
  expanded={expandedHost === item.host.replace(/\./g, '-')}
signalId={signalId}
            onClick={() => handleCardClick(index, item)}
          />
        ))}
      </div>
      {/* Full-width PingHistoryChart (only when expanded) */}
      {expandedHost && signalId && (
        <div style={fullWidthContainerStyle}>
          <PingHistoryChart

            collection={collectionName}
            itemKey={expandedHost}


            signalId={signalId}
//            host={expandedHost}
      host={data[expandedIndex].host}
            timestep="1m"
            maxAgeDays={7}
            onClose={() => setExpandedHost(null)}
          />
        </div>
      )}

      {/* Second grid: cards after the expanded one */}
      {entriesAfterExpanded.length > 0 && (
        <div style={gridStyle}>
          {entriesAfterExpanded.map((item, index) => (
            <PingCard
              key={`${item.host}-${index + expandedIndex + 1}`}
              host={item.host}
              data={item.data}
              refreshedAt={item.refreshedAt}
signalId={signalId}
              onClick={() => handleCardClick(index + expandedIndex + 1, item)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
