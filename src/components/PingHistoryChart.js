import React, { useState, useEffect } from "react";
import { useLiveData } from "../util/LiveDataContext";

import LoadingIndicator from "./LoadingIndicator";

/**
 * PingHistoryChart - Display ping history data as shaded areas with spread
 * Shows data aligned to 24-hour local time (midnight to midnight) with:
 * - Shaded area: min to max spread for each day
 * - White line: average ping time
 * - Different colors for today, yesterday, and previous days
 *
 * @param {string} signalId - The signal UUID
 * @param {string} host - The host being pinged (for the URL)
 * @param {string} timestep - Timestep text (default "1m")
 * @param {number} maxAgeDays - Number of days of history to fetch (default 14)
 * @param {function} onClose - Optional callback when chart is closed
 */
export default function PingHistoryChart(props) {
  const {
    signalId,
    collection,
    itemKey,
    host,
    timestep = "1m",
    maxAgeDays = 14,
    onClose,
  } = props;

//const { isFetchingAllowed } = useLiveData();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [apiUrl, setApiUrl] = useState(null);

  useEffect(() => {
    fetchHistory();
  }, [signalId, host, timestep, maxAgeDays]);

  const fetchHistory = async () => {
    setLoading(true);
    setError(null);

//if (!isFetchingAllowed) {return;}

    try {
      // Construct the history URL for ping data
      // Format: history-{uuid}-snapshot-ping-{host}-{timestep}-maxage-{days}d.json
      //     const cleanHost = host.replace(/[^a-z0-9.-]/gi, '-').toLowerCase();
      const cleanHost = host.replace(/\./g, "-").toLowerCase();

      const url = `https://stackr.ca/history/${signalId}-snapshot-ping-${cleanHost}-${timestep}-maxage-${maxAgeDays}d.json`;
      console.log("PingHistoryChart: Fetching URL:", url);
      console.log("PingHistoryChart: Props:", {
        signalId,
        host,
        timestep,
        maxAgeDays,
      });
      setApiUrl(url);

      // Fetch the actual data
      const response = await fetch(url);
      console.log("PingHistoryChart: Response status:", response.status);

      if (!response.ok) {
        console.error(
          "PingHistoryChart: Fetch failed with status:",
          response.status
        );
        setError("Failed to fetch history data");
        setLoading(false);
        return;
      }

      const json = await response.json();
      console.log("PingHistoryChart: Received data:", json);

      if (json.thingReport && json.thingReport.history) {
        console.log(
          "PingHistoryChart: History length:",
          json.thingReport.history.length
        );
        setData(json.thingReport.history);
      } else {
        console.error("PingHistoryChart: Invalid data format:", json);
        setError("Invalid data format");
      }

      setLoading(false);
    } catch (err) {
      console.error("Error fetching history:", err);
      setError(err.message || "Failed to load history");
      setLoading(false);
    }
  };

  // Parse ping data string to extract min/avg/max
  const parsePingData = (dataString) => {
    // Example: "coop gimmu.com rtt min/avg/max/mdev = 30.070/30.165/30.343/0.125 ms"
    const match = dataString.match(
      /rtt min\/avg\/max\/mdev = ([\d.]+)\/([\d.]+)\/([\d.]+)\/([\d.]+) ms/
    );
    if (match) {
      return {
        min: parseFloat(match[1]),
        avg: parseFloat(match[2]),
        max: parseFloat(match[3]),
        mdev: parseFloat(match[4]),
      };
    }
    return null;
  };
/*
  const containerStyle = {
    backgroundColor: "#fff",
    border: "1px solid #e0e0e0",
    borderRadius: "8px",
    padding: "16px",
    marginTop: "12px",
  };

  const headerStyle = {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "16px",
  };

  const titleStyle = {
    fontSize: "14px",
    fontWeight: "600",
    color: "#333",
    textTransform: "uppercase",
    letterSpacing: "0.5px",
  };

  const closeButtonStyle = {
    padding: "4px 8px",
    backgroundColor: "#f5f5f5",
    border: "1px solid #ddd",
    borderRadius: "4px",
    cursor: "pointer",
    fontSize: "12px",
    color: "#666",
  };

  const chartContainerStyle = {
    position: "relative",
    width: "100%",
    height: "300px",
    backgroundColor: "#fafafa",
    borderRadius: "4px",
    padding: "16px",
  };

  const statsStyle = {
    display: "flex",
    gap: "20px",
    marginTop: "12px",
    fontSize: "12px",
    color: "#666",
    flexWrap: "wrap",
  };

  const statItemStyle = {
    display: "flex",
    flexDirection: "column",
  };

  const statLabelStyle = {
    fontSize: "10px",
    color: "#999",
    textTransform: "uppercase",
  };

  const statValueStyle = {
    fontSize: "14px",
    fontWeight: "600",
    color: "#333",
  };

  const legendStyle = {
    display: "flex",
    gap: "16px",
    marginTop: "12px",
    fontSize: "11px",
    color: "#666",
    flexWrap: "wrap",
  };

  const legendItemStyle = {
    display: "flex",
    alignItems: "center",
    gap: "6px",
  };
*/


  const containerStyle = {
    backgroundColor: "#fff",
    border: "1px solid #e0e0e0",
    borderRadius: "8px",
  //  padding: "16px",
  //padding: window.innerWidth <= 768 ? "8px" : "16px", // REDUCED from "16px" on mobile
  padding: window.innerWidth <= 768 ? "8px" : "16px", // CHANGE: Reduce mobile padding
  marginTop: window.innerWidth <= 768 ? "0" : "12px", // CHANGE: Remove top margin on mobile
//    marginTop: "12px",
  };

  const headerStyle = {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
//    marginBottom: "16px",
  marginBottom: window.innerWidth <= 768 ? "8px" : "16px", // CHANGE: Reduce bottom margin on mobile
  };

  const titleStyle = {
    fontSize: "14px",
    fontWeight: "600",
    color: "#333",
    textTransform: "uppercase",
    letterSpacing: "0.5px",
  };

  const urlStyle = {
    fontSize: "11px",
    color: "#666",
    fontFamily: "monospace",
    backgroundColor: "#f5f5f5",
    padding: "6px 8px",
    borderRadius: "4px",
    marginTop: "8px",
    wordBreak: "break-all",
    border: "1px solid #e0e0e0",
  };

  const closeButtonStyle = {
    padding: "4px 8px",
    backgroundColor: "#f5f5f5",
    border: "1px solid #ddd",
    borderRadius: "4px",
    cursor: "pointer",
    fontSize: "12px",
    color: "#666",
  };

  const chartContainerStyle = {
    position: "relative",
    width: "100%",
//    height: "300px",
  height: window.innerWidth <= 768 ? "150px" : "300px", // CHANGE: Reduce height on mobile
    backgroundColor: "#fafafa",
    borderRadius: "4px",
//    padding: "16px",
  padding: window.innerWidth <= 768 ? "8px" : "16px", // REDUCED from "16px" on mobile
  };

  const statsStyle = {
    display: "flex",
    gap: "20px",
  rowGap: window.innerWidth <= 768 ? "4px" : "20px", // ADD: Control vertical spacing on wrap
//    marginTop: "12px",
  marginTop: window.innerWidth <= 768 ? "8px" : "12px", // CHANGE: Reduce top margin on mobile
    fontSize: "12px",
    color: "#666",
    flexWrap: "wrap",
  };

  const statItemStyle = {
    display: "flex",
    flexDirection: "column",
  };

  const statLabelStyle = {
    fontSize: "10px",
    color: "#999",
    textTransform: "uppercase",
  };

  const statValueStyle = {
    fontSize: "14px",
    fontWeight: "600",
    color: "#333",
  };

  const legendStyle = {
    display: "flex",
    gap: "16px",
//  gap: window.innerWidth <= 768 ? "4px" : "16px", // CHANGE: Reduce gap on mobile
//    marginTop: "12px",
  marginTop: window.innerWidth <= 768 ? "8px" : "12px", // CHANGE: Reduce top margin on mobile
    fontSize: "11px",
    color: "#666",
    flexWrap: "wrap",
  };

  const legendItemStyle = {
    display: "flex",
    alignItems: "center",
    gap: "6px",
  };



  if (loading) {
    return (
      <div style={containerStyle}>
        <div style={{ textAlign: "center", color: "#999", padding: "20px" }}>
<LoadingIndicator minHeight="200px" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={containerStyle}>
        <div style={headerStyle}>
          <div style={titleStyle}>Ping History - {host}</div>
          {onClose && (<>
{/*            <button onClick={onClose} style={closeButtonStyle}>
              Close
            </button>
*/}

  <button
            onClick={() => {
              // Close AlertManager if open
              if (onClose) {
                onClose();
              }
            }}
            style={{
              background: "none",
              border: "none",
              fontSize: "24px",
              cursor: "pointer",
              color: "#999",
              padding: "0 8px",
            }}
          >
            ×
          </button>




</>
          )}
        </div>
        <div style={{ textAlign: "center", color: "#d32f2f", padding: "20px" }}>
          {error}
        </div>
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div style={containerStyle}>
        {apiUrl}{" "}
        <div style={headerStyle}>
          <div style={titleStyle}>Ping History - {host}</div>
          {onClose && (
  <>
{/*          <button onClick={onClose} style={closeButtonStyle}>
              Close
            </button>
*/}
  <button
            onClick={() => {
              // Close AlertManager if open
              if (onClose) {
                onClose();
              }
            }}
            style={{
              background: "none",
              border: "none",
              fontSize: "24px",
              cursor: "pointer",
              color: "#999",
              padding: "0 8px",
            }}
          >
            ×
          </button>


</>
          )}
        </div>
        <div style={{ textAlign: "center", color: "#999", padding: "20px" }}>
          No data points available
        </div>
      </div>
    );
  }
  // Parse and prepare data with timestamps and ping values
  const dataPoints = data
    .map((d) => {
      const pingData = parsePingData(d.event.data);
      if (!pingData) return null;
      //    alert(JSON.stringify(pingData, null, 2))
      const timestamp = new Date(d.eventAt).getTime();
      return {
        min: pingData.min,
        avg: pingData.avg,
        max: pingData.max,
        mdev: pingData.mdev,
        timestamp,
      };
    })
    .filter((d) => d !== null && !isNaN(d.timestamp));

  //alert(JSON.stringify(dataPoints, null, 2));

  if (dataPoints.length === 0) {
    return (
      <div style={containerStyle}>
        <div style={headerStyle}>
          <div style={titleStyle}>Ping History - {host}</div>
          {onClose && (
<>
{/*            <button onClick={onClose} style={closeButtonStyle}>
              Close
            </button>
*/}
  <button
            onClick={() => {
              // Close AlertManager if open
              if (onClose) {
                onClose();
              }
            }}
            style={{
              background: "none",
              border: "none",
              fontSize: "24px",
              cursor: "pointer",
              color: "#999",
              padding: "0 8px",
            }}
          >
            ×
          </button>

</>
          )}
        </div>
        <div style={{ textAlign: "center", color: "#999", padding: "20px" }}>
          No valid ping data points
        </div>
      </div>
    );
  }

  // Get today's date boundaries in local time
  const now = new Date();
  const todayMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  ).getTime();
  const tomorrowMidnight = todayMidnight + 24 * 60 * 60 * 1000;

  // Group data points by day
  const dayGroups = {};
  dataPoints.forEach((point) => {
    const pointDate = new Date(point.timestamp);
    const dayStart = new Date(
      pointDate.getFullYear(),
      pointDate.getMonth(),
      pointDate.getDate()
    ).getTime();

    if (!dayGroups[dayStart]) {
      dayGroups[dayStart] = [];
    }
    dayGroups[dayStart].push(point);
  });

  // Sort days (most recent first)
  const sortedDays = Object.keys(dayGroups)
    .map(Number)
    .sort((a, b) => b - a);

  // Calculate Y-axis ticks
  const calculateYAxisTicks = (dataMin, dataMax) => {
    const dataRange = dataMax - dataMin;

    // Find appropriate tick interval (must be 1, 2, 4, or 5 at some decimal scale)
    const roughInterval = dataRange / 4; // Target ~4-5 ticks
    const magnitude = Math.pow(10, Math.floor(Math.log10(roughInterval)));

    // Test multipliers: 1, 2, 4, 5
    const multipliers = [1, 2, 4, 5, 10];
    let tickInterval = magnitude;

    for (const mult of multipliers) {
      const testInterval = magnitude * mult;
      const numTicks = Math.ceil(dataRange / testInterval);
      if (numTicks >= 3 && numTicks <= 5) {
        tickInterval = testInterval;
        break;
      }
    }

    // Calculate tick values
    const minTick = Math.floor(dataMin / tickInterval) * tickInterval;
    const maxTick = Math.ceil(dataMax / tickInterval) * tickInterval;

    const ticks = [];
    for (let tick = minTick; tick <= maxTick; tick += tickInterval) {
      ticks.push(tick);
    }

    // Ensure we have 4-5 ticks
    if (ticks.length < 4) {
      // Need smaller interval
      tickInterval = tickInterval / 2;
      ticks.length = 0;
      const newMinTick = Math.floor(dataMin / tickInterval) * tickInterval;
      const newMaxTick = Math.ceil(dataMax / tickInterval) * tickInterval;
      for (let tick = newMinTick; tick <= newMaxTick; tick += tickInterval) {
        ticks.push(tick);
      }
    }

    return {
      ticks,
      min: ticks[0],
      max: ticks[ticks.length - 1],
      interval: tickInterval,
    };
  };

  // Calculate min/max across all data (using min and max ping values)
  const allMins = dataPoints.map((d) => d.min);
  const allMaxs = dataPoints.map((d) => d.max);
  const dataMin = Math.min(...allMins);
  const dataMax = Math.max(...allMaxs);

  const yAxis = calculateYAxisTicks(dataMin, dataMax);
  const minWithPadding = yAxis.min;
  const maxWithPadding = yAxis.max;
  const rangeWithPadding = maxWithPadding - minWithPadding;

  // Chart dimensions
  const chartWidth = 800;
  const chartHeight = 250;
  const yAxisWidth = 50; // Space for Y-axis labels
  const msPerDay = 24 * 60 * 60 * 1000;

  // Generate paths for each day
  const dayPaths = sortedDays
    .map((dayStart, index) => {
      const points = dayGroups[dayStart];

      // Calculate time offset within the day (0-24 hours)
      const pathPoints = points.map((point) => {
        const msIntoDay = point.timestamp - dayStart;
        const x = yAxisWidth + (msIntoDay / msPerDay) * chartWidth;
        const yMin =
          chartHeight -
          ((point.min - minWithPadding) / rangeWithPadding) * chartHeight;
        const yAvg =
          chartHeight -
          ((point.avg - minWithPadding) / rangeWithPadding) * chartHeight;
        const yMax =
          chartHeight -
          ((point.max - minWithPadding) / rangeWithPadding) * chartHeight;
        return {
          x,
          yMin,
          yAvg,
          yMax,
          min: point.min,
          avg: point.avg,
          max: point.max,
          timestamp: point.timestamp,
        };
      });
      // Sort by x position
      pathPoints.sort((a, b) => a.x - b.x);

      if (pathPoints.length === 0) return null;

      // Determine color and label based on day
      let fillColor, strokeColor, strokeWidth, label;
      if (dayStart === todayMidnight) {
        // Today - red
        fillColor = "rgba(244, 67, 54, 0.6)";
        strokeColor = "#f44336";
        strokeWidth = 2;
        label = "Today";
      } else if (dayStart === todayMidnight - msPerDay) {
        // Yesterday - black
        fillColor = "rgba(0, 0, 0, 0.6)";
        strokeColor = "#000000";
        strokeWidth = 2;
        label = "Yesterday";
      } else {
        // Previous days - progressively lighter grey
        const daysAgo = Math.floor((todayMidnight - dayStart) / msPerDay);
        const greyValue = Math.min(50 + (daysAgo - 1) * 30, 200);
        fillColor = `rgba(${greyValue}, ${greyValue}, ${greyValue}, 0.6)`;
        strokeColor = `rgb(${greyValue}, ${greyValue}, ${greyValue})`;
        strokeWidth = 1.5;
        const date = new Date(dayStart);
        label = `${date.getMonth() + 1}/${date.getDate()}`;
      }

      // Create area path (min to max)
      // Go forward along max, then backward along min
      const areaPathParts = [];

      // Forward along max line
      pathPoints.forEach((p, i) => {
        if (i === 0) {
          areaPathParts.push(`M ${p.x},${p.yMax}`);
        } else {
          areaPathParts.push(`L ${p.x},${p.yMax}`);
        }
      });

      // Backward along min line
      for (let i = pathPoints.length - 1; i >= 0; i--) {
        areaPathParts.push(`L ${pathPoints[i].x},${pathPoints[i].yMin}`);
      }

      areaPathParts.push("Z"); // Close the path

      //    const areaPath = areaPathParts.join(' ');
      const areaPath = areaPathParts.join("");

      // Create average line path
      const avgPath = `M ${pathPoints
        .map((p) => `${p.x},${p.yAvg}`)
        .join(" L ")}`;

      // Check if we need a dotted line to "now" (only for today)
      let dottedAreaPath = null;
      let dottedAvgPath = null;
      if (dayStart === todayMidnight) {
        const latestPoint = pathPoints[pathPoints.length - 1];
        const nowMs = now.getTime();
        const msIntoToday = nowMs - todayMidnight;
        const nowX = yAxisWidth + (msIntoToday / msPerDay) * chartWidth;

        // Only draw dotted line if latest data is before now
        if (latestPoint.x < nowX && nowX <= yAxisWidth + chartWidth) {
          // Dotted area (rectangle from last point to now)
          dottedAreaPath = `
          M ${latestPoint.x},${latestPoint.yMax}
          L ${nowX},${latestPoint.yMax}
          L ${nowX},${latestPoint.yMin}
          L ${latestPoint.x},${latestPoint.yMin}
          Z
        `;
          // Dotted average line
          dottedAvgPath = `M ${latestPoint.x},${latestPoint.yAvg} L ${nowX},${latestPoint.yAvg}`;
        }
      }

      return {
        areaPath,
        avgPath,
        dottedAreaPath,
        dottedAvgPath,
        fillColor,
        strokeColor,
        strokeWidth,
        dayStart,
        label,
        points: pathPoints,
      };
    })
    .filter((d) => d !== null);

  //alert(JSON.stringify(dayPaths[0], null, 2))

  // Calculate statistics for today only
  const todayPoints = dayGroups[todayMidnight] || [];
  const todayAvgs = todayPoints.map((p) => p.avg).filter((v) => !isNaN(v));
  const todayMins = todayPoints.map((p) => p.min).filter((v) => !isNaN(v));
  const todayMaxs = todayPoints.map((p) => p.max).filter((v) => !isNaN(v));

  const avgOfAvgs =
    todayAvgs.length > 0
      ? todayAvgs.reduce((a, b) => a + b, 0) / todayAvgs.length
      : 0;
  const todayMinVal = todayMins.length > 0 ? Math.min(...todayMins) : 0;
  const todayMaxVal = todayMaxs.length > 0 ? Math.max(...todayMaxs) : 0;
  const latest = todayAvgs.length > 0 ? todayAvgs[todayAvgs.length - 1] : 0;

  // Generate time labels (every 4 hours)
  const timeLabels = [];
  for (let hour = 0; hour <= 24; hour += 4) {
    const x = yAxisWidth + (hour / 24) * chartWidth;
    const label =
      hour === 24 ? "00:00" : `${hour.toString().padStart(2, "0")}:00`;
    timeLabels.push({ x, label });
  }

  return (
    <div style={containerStyle}>
      <div style={headerStyle}>
        <div style={{ flex: 1 }}>
          <div style={titleStyle}>
            Ping {host} - 24 Hour View ({maxAgeDays} days, {timestep} intervals)
          </div>
        </div>
        {onClose && (
<> {/*         <button onClick={onClose} style={closeButtonStyle}>
            Close
          </button>
*/}
  <button
            onClick={() => {
              // Close AlertManager if open
              if (onClose) {
                onClose();
              }
            }}
            style={{
              background: "none",
              border: "none",
              fontSize: "24px",
              cursor: "pointer",
              color: "#999",
              padding: "0 8px",
            }}
          >
            ×
          </button>

</>
        )}
      </div>
      <div style={chartContainerStyle}>
        <svg
          viewBox={`0 0 ${yAxisWidth + chartWidth} ${chartHeight + 30}`}
          style={{
            width: "100%",
            height: "100%",
          }}
        >
          {/* Y-axis ticks */}
          {yAxis.ticks.map((tick, i) => {
            const y =
              chartHeight -
              ((tick - minWithPadding) / rangeWithPadding) * chartHeight;
            const decimals =
              yAxis.interval < 1
                ? Math.max(0, -Math.floor(Math.log10(yAxis.interval)))
                : 0;
            return (
              <g key={i}>
                <line
                  x1={yAxisWidth - 5}
                  y1={y}
                  x2={yAxisWidth}
                  y2={y}
                  stroke="#666"
                  strokeWidth="1"
                />
                <text
                  x={yAxisWidth - 8}
                  y={y}
                  textAnchor="end"
                  alignmentBaseline="middle"
                  fontSize="10"
                  fill="#666"
                >
                  {tick.toFixed(decimals)}
                </text>
              </g>
            );
          })}

          {/* Vertical grid lines (every 4 hours) */}
          {timeLabels.map((label, i) => (
            <g key={i}>
              <line
                x1={label.x}
                y1="0"
                x2={label.x}
                y2={chartHeight}
                stroke="#e0e0e0"
                strokeWidth="1"
                strokeDasharray={
                  label.x === yAxisWidth || label.x === yAxisWidth + chartWidth
                    ? "0"
                    : "2,2"
                }
              />
              <text
                x={label.x}
                y={chartHeight + 15}
                textAnchor="middle"
                fontSize="10"
                fill="#999"
              >
                {label.label}
              </text>
            </g>
          ))}

          {/* Render all day paths (oldest to newest, so today is on top) */}
          {dayPaths
            .slice()
            .reverse()
            .map((dayPath) => (
              <g key={dayPath.dayStart}>
                {/* Shaded area (min to max) */}
                <path
                  d={dayPath.areaPath}
                  fill={dayPath.fillColor}
                  stroke="none"
                />

                {/* Dotted area from latest data to "now" (only for today) */}
                {dayPath.dottedAreaPath && (
                  <path
                    d={dayPath.dottedAreaPath}
                    fill={dayPath.fillColor}
                    stroke="none"
                    opacity="0.5"
                  />
                )}

                {/* Average line (white) */}
                {/*
              <path
                d={dayPath.avgPath}
                fill="none"
                stroke="#ffffff"
                strokeWidth={dayPath.strokeWidth}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
*/}

                {/* Dotted average line to "now" (only for today) */}
                {/*
              {dayPath.dottedAvgPath && (
                <path
                  d={dayPath.dottedAvgPath}
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth={dayPath.strokeWidth}
                  strokeLinecap="round"
                  strokeDasharray="3,3"
                  opacity="0.5"
                />
              )}
*/}
              </g>
            ))}

          {/* Current time indicator (vertical line) */}
          {(() => {
            const nowMs = now.getTime();
            const msIntoToday = nowMs - todayMidnight;
            if (msIntoToday >= 0 && msIntoToday <= msPerDay) {
              const nowX = yAxisWidth + (msIntoToday / msPerDay) * chartWidth;
              return (
                <line
                  x1={nowX}
                  y1="0"
                  x2={nowX}
                  y2={chartHeight}
                  stroke="#2196F3"
                  strokeWidth="1.5"
                  strokeDasharray="4,4"
                  opacity="0.5"
                />
              );
            }
            return null;
          })()}
        </svg>
      </div>

      {/* Legend */}
      <div style={legendStyle}>
        {dayPaths.map((dayPath) => (
          <div key={dayPath.dayStart} style={legendItemStyle}>
            <svg width="20" height="12">
              <rect
                x="0"
                y="3"
                width="20"
                height="6"
                fill={dayPath.fillColor}
              />
              <line
                x1="0"
                y1="6"
                x2="20"
                y2="6"
                stroke="#ffffff"
                strokeWidth="2"
              />
            </svg>
            <span>{dayPath.label}</span>
          </div>
        ))}
      </div>

      {/* Statistics (Today only) */}
      <div style={statsStyle}>
        <div style={statItemStyle}>
          <div style={statLabelStyle}>Current Avg (Today)</div>
          <div style={statValueStyle}>{latest.toFixed(2)} ms</div>
        </div>
        <div style={statItemStyle}>
          <div style={statLabelStyle}>Avg of Avgs (Today)</div>
          <div style={statValueStyle}>{avgOfAvgs.toFixed(2)} ms</div>
        </div>
        <div style={statItemStyle}>
          <div style={statLabelStyle}>Min (Today)</div>
          <div style={statValueStyle}>{todayMinVal.toFixed(2)} ms</div>
        </div>
        <div style={statItemStyle}>
          <div style={statLabelStyle}>Max (Today)</div>
          <div style={statValueStyle}>{todayMaxVal.toFixed(2)} ms</div>
        </div>
        <div style={statItemStyle}>
          <div style={statLabelStyle}>All-Time Min</div>
          <div style={statValueStyle}>{dataMin.toFixed(2)} ms</div>
        </div>
        <div style={statItemStyle}>
          <div style={statLabelStyle}>All-Time Max</div>
          <div style={statValueStyle}>{dataMax.toFixed(2)} ms</div>
        </div>
        <div style={statItemStyle}>
          <div style={statLabelStyle}>Total Points</div>
          <div style={statValueStyle}>{dataPoints.length}</div>
        </div>
      </div>
    </div>
  );
}
