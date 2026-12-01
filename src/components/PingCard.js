import React, { useState } from "react";

import PingMiniChart from "./PingMiniChart";

/**
 * PingCard - Display a single ping result with host and RTT stats
 * @param {string} host - The hostname or IP being pinged
 * @param {string} data - The ping result string
 * @param {string} refreshedAt - ISO timestamp of when the ping was taken
 * @param {function} onClick - Optional click handler
 */
export default function PingCard(props) {
  const { signalId,host, data, refreshedAt, onClick, style = {} } = props;
  const [isHovered, setIsHovered] = useState(false);

  // Parse RTT data from ping string
  const parseRTT = (dataString) => {
    if (!dataString) return null;
    
    // Match pattern: rtt min/avg/max/mdev = X/Y/Z/W ms
    const rttMatch = dataString.match(/rtt min\/avg\/max\/mdev = ([\d.]+)\/([\d.]+)\/([\d.]+)\/([\d.]+) ms/);
    
    if (rttMatch) {
      return {
        min: parseFloat(rttMatch[1]),
        avg: parseFloat(rttMatch[2]),
        max: parseFloat(rttMatch[3]),
        mdev: parseFloat(rttMatch[4]),
      };
    }
    
    return null;
  };

  const rtt = parseRTT(data);
  const hasRTT = rtt !== null;
  const isReachable = hasRTT || (data && data.includes(host));
  const isUnreachable = !isReachable && data;

  // Format timestamp
  const formatTime = (isoString) => {
    if (!isoString) return "";
    try {
      const date = new Date(isoString);
      return date.toLocaleTimeString();
    } catch {
      return "";
    }
  };

  const cardStyle = {
  position: "relative",  // Add this line
    padding: "14px",
    backgroundColor: isUnreachable ? "#ffebee" : isReachable ? "#e8f5e9" : "#f5f5f5",
    border: `1px solid ${isUnreachable ? "#ef5350" : isReachable ? "#66bb6a" : "#ddd"}`,
    borderRadius: "8px",
    cursor: onClick ? "pointer" : "default",
    transition: "all 0.2s",
    boxShadow: isHovered ? "0 2px 8px rgba(0,0,0,0.1)" : "0 1px 3px rgba(0,0,0,0.05)",
    transform: isHovered ? "translateY(-2px)" : "translateY(0)",
    ...style,
  };

  const hostStyle = {
    fontSize: "13px",
    fontWeight: "600",
    color: "#333",
    marginBottom: "8px",
    fontFamily: "monospace",
  };

  const rttContainerStyle = {
    display: "grid",
    gridTemplateColumns: "repeat(2, 1fr)",
    gap: "8px",
    marginTop: "8px",
  };

  const rttItemStyle = {
    display: "flex",
    flexDirection: "column",
  };

  const rttLabelStyle = {
    fontSize: "10px",
    color: "#666",
    textTransform: "uppercase",
    letterSpacing: "0.5px",
    marginBottom: "2px",
  };

  const rttValueStyle = {
    fontSize: "16px",
    fontWeight: "700",
    color: "#333",
  };

  const rttUnitStyle = {
    fontSize: "11px",
    color: "#999",
    marginLeft: "2px",
  };

  const statusStyle = {
    fontSize: "12px",
    color: isUnreachable ? "#d32f2f" : "#388e3c",
    fontWeight: "500",
    marginTop: "4px",
  };

  const timestampStyle = {
    fontSize: "10px",
    color: "#999",
    marginTop: "8px",
  };

  return (
    <div
      style={cardStyle}
      onClick={onClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div style={hostStyle}>{host}</div>
      
      {hasRTT ? (
        <div style={rttContainerStyle}>
          <div style={rttItemStyle}>
            <div style={rttLabelStyle}>Min</div>
            <div style={rttValueStyle}>
              {rtt.min}
              <span style={rttUnitStyle}>ms</span>
            </div>
          </div>
          <div style={rttItemStyle}>
            <div style={rttLabelStyle}>Avg</div>
            <div style={rttValueStyle}>
              {rtt.avg}
              <span style={rttUnitStyle}>ms</span>
            </div>
          </div>
          <div style={rttItemStyle}>
            <div style={rttLabelStyle}>Max</div>
            <div style={rttValueStyle}>
              {rtt.max}
              <span style={rttUnitStyle}>ms</span>
            </div>
          </div>
          <div style={rttItemStyle}>
            <div style={rttLabelStyle}>Jitter</div>
            <div style={rttValueStyle}>
              {rtt.mdev}
              <span style={rttUnitStyle}>ms</span>
            </div>
          </div>
        </div>
      ) : (
        <div style={statusStyle}>
          {isReachable ? "✓ Reachable" : "✗ Unreachable"}
        </div>
      )}
      
      {refreshedAt && (
        <div style={timestampStyle}>
          Last checked: {formatTime(refreshedAt)}
        </div>
      )}
<PingMiniChart
  signalId={signalId}
  host={host}
  timestep="10m"
  enabled={true}
  maxAgeDays={7}
/>
    </div>
  );
}
