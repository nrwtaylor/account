import React, { useState, useEffect, useCallback } from "react";

import { useLiveData } from "../util/LiveDataContext";
import { useHistoryData } from "../util/useHistoryData";
import { useSubscriber } from "../util/SubscriberContext";

import { convertToMilliseconds, parsePeriod } from "stack-js/src/util/time.js";


import LoadingIndicator from "./LoadingIndicator";
/**
 * HistoryChart - Display historical data as an inline chart
 * Shows data aligned to 24-hour local time (midnight to midnight) with:
 * - Red line: today's data
 * - Black line: yesterday's data
 * - Grey lines: previous days (progressively lighter)
 * - Dashed colored lines: forecast paths
 *
 * @param {string} signalId - The signal UUID
 * @param {string} collection - Collection name (e.g., "transducers", "temperature")
 * @param {string} itemKey - The specific key being charted
 * @param {string} timestep - Timestep text (default "5m")
 * @param {number} maxAgeDays - Number of days of history to fetch (default 7)
 * @param {string} unit - Unit for the value
 * @param {function} onClose - Optional callback when chart is closed
 */
const forecastOnTop = false;    
const forecastOpacity = 0.4




export default function HistoryChart(props) {
  const {
    signalId,
    collection,
    itemKey,
    timestep = "5m",
timeWindow = "1d",
    maxAgeDays = 14,
    unit = "",
    onClose,
    forecastThreshold = null,
    forecastBreachPath = null,
    forecastBreachPoint = null,
    showForecastPaths = true,
  } = props;

  const { isFetchingAllowed } = useLiveData();

const msPerWindow = convertToMilliseconds(timeWindow);

const { data, loading, error } = useHistoryData({
  signalId, collection, itemKey, timestep, maxAgeDays,
  isFetchingAllowed,
});



const { apiKey } = useSubscriber();
const [revealerOpen, setRevealerOpen] = useState(false);
const [responseRevealerOpen, setResponseRevealerOpen] = useState(false);

const collectionPart = collection === "Sensors" ? "" : `${collection}-`;
const historyUrl = `https://stackr.ca/history/${signalId}-snapshot-${collectionPart}${itemKey.toLowerCase()}-${timestep}-maxage-${maxAgeDays}d.json`;

//const predictionPeriod = '24h';
const predictionPeriod = timeWindow;


const forecastUrl = `https://stackr.ca/forecast/${signalId}-snapshot-${collectionPart}${itemKey.toLowerCase()}-predictionperiod-${predictionPeriod}-lookback-{timeWindow}.json`;



const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

//  const [data, setData] = useState(null);
  const [forecastData, setForecastData] = useState(null);
//  const [loading, setLoading] = useState(true);
  const [forecastLoading, setForecastLoading] = useState(false);

//  const [error, setError] = useState(null);
  const [apiUrl, setApiUrl] = useState(null);

  useEffect(() => {

    if (showForecastPaths) {
      setForecastData(null);
      setForecastLoading(true);
      fetchForecast().finally(() => setForecastLoading(false));
    } else {
 //     setForecastData(null);
  if (forecastData !== null) setForecastData(null); // only update if needed

    }
  }, [signalId, collection, itemKey, timestep, maxAgeDays, isFetchingAllowed, showForecastPaths]);

  const calculateOpacityByDay = (
    daysFromToday,
    minOpacity = 0.3,
    maxOpacity = 0.8,
    dropPerDay = 0.15
  ) => {
    const opacity = maxOpacity - daysFromToday * dropPerDay;
    return Math.max(minOpacity, Math.min(maxOpacity, opacity));
  };

  const fetchForecast = useCallback(async () => {
    try {
      const collectionPart = collection === "Sensors" ? "" : `${collection}-`;
      const url = `https://stackr.ca/forecast/${signalId}-snapshot-${collectionPart}${itemKey.toLowerCase()}.json`;

      const response = await fetch(url);
      console.log("HistoryChart forecast response", response);
      if (!response.ok) {
        console.log("Forecast not available");
        return;
      }

      const json = await response.json();
      console.log("HistoryChart forecast", json);
      if (json.thingReport?.forecast?.paths) {
        setForecastData(json.thingReport.forecast.paths);
        console.log(
          `Loaded ${json.thingReport.forecast.paths.length} forecast paths`
        );
      }
    } catch (err) {
      console.error("Error fetching forecast:", err);
    }
  // ...
}, [signalId, collection, itemKey]); // ✅ add deps

  const containerStyle = {
    backgroundColor: "#fff",
    border: "1px solid #e0e0e0",
    borderRadius: "8px",
    padding: isMobile ? "8px" : "16px",
    marginTop: isMobile ? "0" : "12px",
  };

  const headerStyle = {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: isMobile ? "8px" : "16px",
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
    height: isMobile ? "150px" : "300px",
    backgroundColor: "#fafafa",
    borderRadius: "4px",
    padding: isMobile ? "8px" : "16px",
  };

  const statsStyle = {
    display: "flex",
    gap: "20px",
    rowGap: isMobile ? "4px" : "20px",
    marginTop: isMobile ? "8px" : "12px",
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
    marginTop: isMobile ? "8px" : "12px",
    fontSize: "11px",
    color: "#666",
    flexWrap: "wrap",
  };

  const legendItemStyle = {
    display: "flex",
    alignItems: "center",
    gap: "6px",
  };

  const CloseButton = () => (
    <button
      onClick={() => {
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
  );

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
          <div style={titleStyle}>History - {itemKey}</div>
          {onClose && <CloseButton />}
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
        <div style={headerStyle}>
          <div style={titleStyle}>History - {itemKey}</div>
          {onClose && <CloseButton />}
        </div>
        <div style={{ textAlign: "center", color: "#999", padding: "20px" }}>
          No data points available
        </div>
      </div>
    );
  }

  // Parse and prepare data with timestamps
  const dataPoints = data
    .map((d) => {
      const val = d.event;
      const numVal = typeof val === "string" ? parseFloat(val) : val;
      const timestamp = new Date(d.eventAt).getTime();
      return { value: numVal, timestamp };
    })
    .filter((d) => !isNaN(d.value) && !isNaN(d.timestamp));

  if (dataPoints.length === 0) {
    return (
      <div style={containerStyle}>
        <div style={headerStyle}>
          <div style={titleStyle}>History - {itemKey}</div>
          {onClose && <CloseButton />}
        </div>
        <div style={{ textAlign: "center", color: "#999", padding: "20px" }}>
          No valid data points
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

const localMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

dataPoints.forEach((point) => {
  const d = new Date(point.timestamp);
//  const localMidnight = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const msFromMidnight = point.timestamp - localMidnight;
  const windowStart = localMidnight + Math.floor(msFromMidnight / msPerWindow) * msPerWindow;
  if (!dayGroups[windowStart]) dayGroups[windowStart] = [];
  dayGroups[windowStart].push(point);
});


  // Sort days (most recent first)
  const sortedDays = Object.keys(dayGroups)
    .map(Number)
    .sort((a, b) => b - a);

  // Calculate Y-axis ticks
  const calculateYAxisTicks = (dataMin, dataMax) => {
    const dataRange = dataMax - dataMin;

    const roughInterval = dataRange / 4;
    const magnitude = Math.pow(10, Math.floor(Math.log10(roughInterval)));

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

    const minTick = Math.floor(dataMin / tickInterval) * tickInterval;
    const maxTick = Math.ceil(dataMax / tickInterval) * tickInterval;

    const ticks = [];
    for (let tick = minTick; tick <= maxTick; tick += tickInterval) {
      ticks.push(tick);
    }

    if (ticks.length < 4) {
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

  // Chart dimensions (needed for path generation)
  const chartWidth = 800;
  const chartHeight = 250;
  const yAxisWidth = 50;

const msPerDay = 24 * 60 * 60 * 1000; // keep for forecast logic
//const msPerWindow = convertToMilliseconds(timeWindow);

  // Generate paths for each day
  const dayPaths = sortedDays
    .map((dayStart, index) => {
      const points = dayGroups[dayStart];

      // We'll calculate positions later after y-axis is determined
      // For now, just store the raw points
      const pathPoints = points.map((point) => {
        return { 
          value: point.value, 
          timestamp: point.timestamp,
          dayStart: dayStart,
          msIntoDay: point.timestamp - dayStart

        };
      });

      pathPoints.sort((a, b) => a.timestamp - b.timestamp);

      if (pathPoints.length === 0) return null;

const localMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
const currentWindowStart = localMidnight + Math.floor((now.getTime() - localMidnight) / msPerWindow) * msPerWindow;
const previousWindowStart = currentWindowStart - msPerWindow;

let stroke, strokeWidth, label;
if (dayStart === currentWindowStart) {
  stroke = "#f44336";
  strokeWidth = 4;
  label = "Current";
} else if (dayStart === previousWindowStart) {
  stroke = "#000000";
  strokeWidth = 4;
  label = "Previous";
} else {
  const periodsAgo = Math.floor((currentWindowStart - dayStart) / msPerWindow);
  const greyValue = Math.min(50 + (periodsAgo - 1) * 30, 200);
  stroke = `rgb(${greyValue}, ${greyValue}, ${greyValue})`;
  strokeWidth = 1.5;
  const date = new Date(dayStart);
  label = `${date.getMonth() + 1}/${date.getDate()} ${date.getHours().toString().padStart(2,"0")}:${date.getMinutes().toString().padStart(2,"0")}`;
}

      return {
        stroke,
        strokeWidth,
        dayStart,
        label,
        points: pathPoints,
      };
    })
    .filter((d) => d !== null);

  // Parse forecast data into paths (store raw data first)
  const forecastPathsRaw = [];
  const tomorrowForecastPathsRaw = [];

  if (forecastData && forecastData.length > 0) {
    // Generate color array
    const colorArr = forecastData.map((p, index, arr) => {
      if (p.similarity === undefined || isNaN(p.similarity)) {
        console.warn(
          `HistoryChart Path at index ${index} has undefined/NaN similarity`,
          p
        );
        p.similarity = 0;
      }
      const definedSimilarities = arr.filter(
        (item) => item.similarity !== undefined && !isNaN(item.similarity)
      );
      const maxSimilarity = definedSimilarities.length
        ? Math.max(...definedSimilarities.map((p) => p.similarity))
        : 0;
      const relativeIntensity =
        maxSimilarity > 0 ? p.similarity / maxSimilarity : 0;
      const opacityScale = 0.35;
      const minOpacity = 0.4;
      const maxOpacity = 1.0;
      const opacity =
        maxSimilarity > 0
          ? p.similarity === maxSimilarity
            ? maxOpacity
            : Math.max(
                minOpacity,
                minOpacity +
                  (maxOpacity - minOpacity) *
                    Math.pow(relativeIntensity, opacityScale)
              )
          : minOpacity;
      return `rgba(255, 0, 0, ${opacity})`;
    });

    const tomorrowColorArr = colorArr.map((c) =>
      c.replace("255, 0, 0", "0, 0, 255")
    );

    forecastData.forEach((path, pathIndex) => {
      if (!path.events || path.events.length === 0) return;

      const nowMs = now.getTime();
      
      // TODAY'S FORECAST
      const todayForecastPoints = path.events
        .map((e) => {
          const timestamp = new Date(e.eventAt).getTime();
          const value =
            typeof e.event === "string" ? parseFloat(e.event) : e.event;

          if (timestamp < nowMs || timestamp >= tomorrowMidnight) {
            return null;
          }

          return { value, timestamp };
        })
        .filter((p) => p !== null && !isNaN(p.value));

      if (todayForecastPoints.length > 0) {
        forecastPathsRaw.push({
          points: todayForecastPoints,
          stroke: colorArr[pathIndex % colorArr.length],
          pathId: pathIndex,
          label: `Forecast ${pathIndex + 1}`,
        });
      }

      // TOMORROW'S FORECAST
      const nowPlus24h = nowMs + msPerDay;
      const tomorrowForecastPoints = path.events
        .map((e) => {
          const timestamp = new Date(e.eventAt).getTime();
          const value =
            typeof e.event === "string" ? parseFloat(e.event) : e.event;

          if (timestamp < tomorrowMidnight || timestamp >= nowPlus24h) {
            return null;
          }

          return { value, timestamp };
        })
        .filter((p) => p !== null && !isNaN(p.value));

      if (tomorrowForecastPoints.length > 0) {
        tomorrowForecastPathsRaw.push({
          points: tomorrowForecastPoints,
          stroke: tomorrowColorArr[pathIndex % tomorrowColorArr.length],
          pathId: pathIndex,
          label: `Tomorrow ${pathIndex + 1}`,
        });
      }
    });
  }

  // Highlight the specific breach forecast path if provided
  const breachPathSegmentsRaw = [];
  let breachPointRaw = null;

  if (
    forecastBreachPath &&
    forecastBreachPath.length > 0 &&
    forecastThreshold !== null
  ) {
    const nowMs = now.getTime();
    const pointsToPlot = forecastBreachPath;

    // Group breach path points by day
    const breachDayGroups = {};

    pointsToPlot.forEach((p) => {
      const timestamp = new Date(p.time).getTime();

      if (timestamp < nowMs) return;

      const value = p.value;

      const pointDate = new Date(timestamp);
      const dayStart = new Date(
        pointDate.getFullYear(),
        pointDate.getMonth(),
        pointDate.getDate()
      ).getTime();

      if (!breachDayGroups[dayStart]) {
        breachDayGroups[dayStart] = [];
      }

      breachDayGroups[dayStart].push({
        timestamp,
        value,
        confidence: p.confidence,
        dayStart,
      });
    });

    // Create path segments for each day
    Object.keys(breachDayGroups)
      .sort((a, b) => Number(a) - Number(b))
      .forEach((dayStart) => {
        const dayStartNum = Number(dayStart);
        const points = breachDayGroups[dayStart];

        if (points.length > 0) {
          const daysFromToday = Math.floor(
            (dayStartNum - todayMidnight) / msPerDay
          );

          let stroke;
          if (daysFromToday === 0) {
            stroke = `rgba(255, 0, 0, ${calculateOpacityByDay(0)})`;
          } else if (daysFromToday === 1) {
            stroke = `rgba(0, 0, 255, ${calculateOpacityByDay(0)})`;
          } else {
            const opacity = calculateOpacityByDay(daysFromToday - 1);
            stroke = `rgba(0, 0, 255, ${opacity})`;
          }

          breachPathSegmentsRaw.push({
            points: points,
            dayStart: dayStartNum,
            stroke,
          });
        }
      });
  }

  // Calculate breach point from forecastBreachPoint prop if provided
  if (
    forecastBreachPoint &&
    forecastBreachPoint.time &&
    forecastBreachPoint.value !== null
  ) {
    const timestamp = new Date(forecastBreachPoint.time).getTime();
    const value = forecastBreachPoint.value;

    breachPointRaw = { value, timestamp };
  }

  // ===== COLLECT VALUES FROM RENDERED DATA ONLY =====
  const allValues = [];

  // From day paths
  dayPaths.forEach(dayPath => {
    allValues.push(...dayPath.points.map(p => p.value));
  });

  // From forecast paths
  forecastPathsRaw.forEach(fp => {
    allValues.push(...fp.points.map(p => p.value));
  });

  tomorrowForecastPathsRaw.forEach(fp => {
    allValues.push(...fp.points.map(p => p.value));
  });

  // From breach segments
  breachPathSegmentsRaw.forEach(seg => {
    allValues.push(...seg.points.map(p => p.value));
  });

  // Add breach point
  if (breachPointRaw) {
    allValues.push(breachPointRaw.value);
  }

  // Calculate Y-axis from rendered data
  const dataMin = allValues.length > 0 ? Math.min(...allValues) : 0;
  const dataMax = allValues.length > 0 ? Math.max(...allValues) : 100;

  const yAxis = calculateYAxisTicks(dataMin, dataMax);
  const minWithPadding = yAxis.min;
  const maxWithPadding = yAxis.max;
  const rangeWithPadding = maxWithPadding - minWithPadding;

  // ===== NOW GENERATE ACTUAL PATHS WITH CORRECT Y-AXIS =====
  
  // Convert day paths to SVG paths
  dayPaths.forEach(dayPath => {
    const pathPoints = dayPath.points.map(point => {
const msIntoWindow = point.timestamp - dayPath.dayStart;
  //    const x = yAxisWidth + (point.msIntoDay / msPerDay) * chartWidth;
const x = yAxisWidth + (msIntoWindow / msPerWindow) * chartWidth;

      const y =
        chartHeight -
        ((point.value - minWithPadding) / rangeWithPadding) * chartHeight;
      return { x, y, value: point.value, timestamp: point.timestamp };
    });

    pathPoints.sort((a, b) => a.x - b.x);

    const path = `M ${pathPoints.map((p) => `${p.x},${p.y}`).join(" L ")}`;

    let dottedPath = null;

const currentWindowStart = Math.floor(now.getTime() / msPerWindow) * msPerWindow;


    if (dayPath.dayStart === currentWindowStart) {
      const latestPoint = pathPoints[pathPoints.length - 1];
      const nowMs = now.getTime();
      const msIntoToday = nowMs - currentWindowStart;
      const nowX = yAxisWidth + (msIntoToday / msPerDay) * chartWidth;

      if (latestPoint.x < nowX && nowX <= yAxisWidth + chartWidth) {
        dottedPath = `M ${latestPoint.x},${latestPoint.y} L ${nowX},${latestPoint.y}`;
      }
    }

    dayPath.path = path;
    dayPath.dottedPath = dottedPath;
    dayPath.renderedPoints = pathPoints;
  });

  // Convert forecast paths to SVG paths
  const forecastPaths = forecastPathsRaw.map(fp => {
    const pathPoints = fp.points.map(p => {
      const msFromMidnight = p.timestamp - todayMidnight;
      const x = yAxisWidth + (msFromMidnight / msPerDay) * chartWidth;
      const y =
        chartHeight -
        ((p.value - minWithPadding) / rangeWithPadding) * chartHeight;
      return { x, y, value: p.value, timestamp: p.timestamp };
    });

    const pathString = `M ${pathPoints.map((p) => `${p.x},${p.y}`).join(" L ")}`;
    
    return {
      path: pathString,
      stroke: fp.stroke,
      pathId: fp.pathId,
      label: fp.label,
    };
  });

  const tomorrowForecastPaths = tomorrowForecastPathsRaw.map(fp => {
    const pathPoints = fp.points.map(p => {
      const msFromTomorrowMidnight = p.timestamp - tomorrowMidnight;
      const x = yAxisWidth + (msFromTomorrowMidnight / msPerDay) * chartWidth;
      const y =
        chartHeight -
        ((p.value - minWithPadding) / rangeWithPadding) * chartHeight;
      return { x, y, value: p.value, timestamp: p.timestamp };
    });

    const pathString = `M ${pathPoints.map((p) => `${p.x},${p.y}`).join(" L ")}`;
    
    return {
      path: pathString,
      stroke: fp.stroke,
      pathId: fp.pathId,
      label: fp.label,
    };
  });

  // Convert breach segments to SVG paths
  const breachPathSegments = breachPathSegmentsRaw.map(seg => {
    const segmentPoints = seg.points.map((p) => {
      const msFromDayStart = p.timestamp - seg.dayStart;
      const x = yAxisWidth + (msFromDayStart / msPerDay) * chartWidth;
      const y =
        chartHeight -
        ((p.value - minWithPadding) / rangeWithPadding) * chartHeight;

      return {
        x,
        y,
        value: p.value,
        timestamp: p.timestamp,
        confidence: p.confidence,
      };
    });

    const pathString = `M ${segmentPoints
      .map((p) => `${p.x},${p.y}`)
      .join(" L ")}`;

    return {
      path: pathString,
      points: segmentPoints,
      dayStart: seg.dayStart,
      stroke: seg.stroke,
    };
  });

  // Convert breach point
  let breachPoint = null;
  if (breachPointRaw) {
    const pointDate = new Date(breachPointRaw.timestamp);
    const dayStart = new Date(
      pointDate.getFullYear(),
      pointDate.getMonth(),
      pointDate.getDate()
    ).getTime();

    const msFromDayStart = breachPointRaw.timestamp - dayStart;
    const x = yAxisWidth + (msFromDayStart / msPerDay) * chartWidth;
    const y =
      chartHeight - ((breachPointRaw.value - minWithPadding) / rangeWithPadding) * chartHeight;

    breachPoint = { x, y, value: breachPointRaw.value, timestamp: breachPointRaw.timestamp };
  }

  // Calculate statistics for today only
  const todayPoints = dayGroups[todayMidnight] || [];
  const todayValues = todayPoints.map((p) => p.value).filter((v) => !isNaN(v));

  const avg =
    todayValues.length > 0
      ? todayValues.reduce((a, b) => a + b, 0) / todayValues.length
      : 0;
  const todayMin = todayValues.length > 0 ? Math.min(...todayValues) : 0;
  const todayMax = todayValues.length > 0 ? Math.max(...todayValues) : 0;
  const latest =
    todayValues.length > 0 ? todayValues[todayValues.length - 1] : 0;

  // Generate time labels (every 4 hours)
/*
  const timeLabels = [];
  for (let hour = 0; hour <= 24; hour += 4) {
    const x = yAxisWidth + (hour / 24) * chartWidth;
    const label =
      hour === 24 ? "00:00" : `${hour.toString().padStart(2, "0")}:00`;
    timeLabels.push({ x, label });
  }
*/
/*
const labelIntervalMs = msPerWindow / 6;
const timeLabels = [];
for (let i = 0; i <= 6; i++) {
  const ms = i * labelIntervalMs;
  const x = yAxisWidth + (ms / msPerWindow) * chartWidth;
  const date = new Date(Math.floor(now.getTime() / msPerWindow) * msPerWindow + ms);
  const label = `${date.getHours().toString().padStart(2,"0")}:${date.getMinutes().toString().padStart(2,"0")}`;
  timeLabels.push({ x, label });
}
*/

const currentWindowStart = Math.floor((now.getTime() - localMidnight) / msPerWindow) * msPerWindow + localMidnight;
const labelIntervalMs = msPerWindow / 6;
const timeLabels = [];
for (let i = 0; i <= 6; i++) {
  const ms = i * labelIntervalMs;
  const x = yAxisWidth + (ms / msPerWindow) * chartWidth;
  const date = new Date(currentWindowStart + ms);
  const label = `${date.getHours().toString().padStart(2,"0")}:${date.getMinutes().toString().padStart(2,"0")}`;
  timeLabels.push({ x, label });
}

const fmt = (val) => val != null ? `${val.toFixed(2)} ${unit}` : "—";

  return (
    <div style={containerStyle}>
      <div style={headerStyle}>
        <div style={{ flex: 1 }}>
          <div style={titleStyle}>
            {itemKey} - 24 Hour View ({maxAgeDays} days, {timestep} intervals)
            {forecastLoading && (
              <span
                style={{
                  marginLeft: "8px",
                  fontSize: "11px",
                  color: "#999",
                  fontWeight: "normal",
                }}
              >
                (loading forecast...)
              </span>
            )}
            {!forecastLoading &&
              forecastPaths.length > 0 &&
              ` + ${forecastPaths.length} Forecast${
                forecastPaths.length > 1 ? "s" : ""
              }`}
          </div>
          {false && apiUrl && <div style={urlStyle}>{apiUrl}</div>}
        </div>
        {onClose && <CloseButton />}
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

          {/* Render TODAY'S forecast paths (red) */}
          {!forecastOnTop && forecastPaths.map((forecastPath) => (
            <g key={`forecast-today-${forecastPath.pathId}`}>
              <path
                d={forecastPath.path}
                fill="none"
                stroke={forecastPath.stroke}
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="5,5"
                opacity={forecastOpacity}
              />
            </g>
          ))}

          {/* Render TOMORROW'S forecast paths (blue) */}
          {!forecastOnTop && tomorrowForecastPaths.map((forecastPath) => (
            <g key={`forecast-tomorrow-${forecastPath.pathId}`}>
              <path
                d={forecastPath.path}
                fill="none"
                stroke={forecastPath.stroke}
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="5,5"
                opacity={forecastOpacity}
              />
            </g>
          ))}

          {/* Render all day paths (oldest to newest, so today is on top) */}
          {dayPaths
            .slice()
            .reverse()
            .map((dayPath) => (
              <g key={dayPath.dayStart}>
                <path
                  d={dayPath.path}
                  fill="none"
                  stroke={dayPath.stroke}
                  strokeWidth={dayPath.strokeWidth}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {dayPath.dottedPath && (
                  <path
                    d={dayPath.dottedPath}
                    fill="none"
                    stroke={dayPath.stroke}
                    strokeWidth={dayPath.strokeWidth}
                    strokeLinecap="round"
                    strokeDasharray="3,3"
                  />
                )}
              </g>
            ))}

          {/* Render TODAY'S forecast paths (red) on top if forecastOnTop */}
          {forecastOnTop && forecastPaths.map((forecastPath) => (
            <g key={`forecast-today-${forecastPath.pathId}`}>
              <path
                d={forecastPath.path}
                fill="none"
                stroke={forecastPath.stroke}
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="5,5"
                opacity={forecastOpacity}
              />
            </g>
          ))}

          {/* Render TOMORROW'S forecast paths (blue) on top if forecastOnTop */}
          {forecastOnTop && tomorrowForecastPaths.map((forecastPath) => (
            <g key={`forecast-tomorrow-${forecastPath.pathId}`}>
              <path
                d={forecastPath.path}
                fill="none"
                stroke={forecastPath.stroke}
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="5,5"
                opacity={forecastOpacity}
              />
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

          {/* Forecast threshold line */}
          {forecastThreshold !== null &&
            (() => {
              const y =
                chartHeight -
                ((forecastThreshold - minWithPadding) / rangeWithPadding) *
                  chartHeight;
              return (
                <g key="threshold-line">
                  <line
                    x1={yAxisWidth}
                    y1={y}
                    x2={yAxisWidth + chartWidth}
                    y2={y}
                    stroke="#ff9800"
                    strokeWidth="2"
                    strokeDasharray="8,4"
                    opacity="0.8"
                  />
                  <text
                    x={yAxisWidth + chartWidth - 5}
                    y={y - 5}
                    textAnchor="end"
                    fontSize="11"
                    fill="#ff9800"
                    fontWeight="600"
                  >
                    Threshold: {forecastThreshold}
                  </text>
                </g>
              );
            })()}

          {/* Highlighted breach forecast path segments */}
          {breachPathSegments.map((segment, index) => (
            <path
              key={`breach-segment-${index}`}
              d={segment.path}
              fill="none"
              stroke={segment.stroke}
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="5,5"
            />
          ))}

          {/* Breach point marker */}
          {breachPoint && (
            <g key="breach-marker">
              <circle
                cx={breachPoint.x}
                cy={breachPoint.y}
                r="6"
                fill="#ff1744"
                stroke="#fff"
                strokeWidth="2"
              />
              <circle
                cx={breachPoint.x}
                cy={breachPoint.y}
                r="10"
                fill="none"
                stroke="#ff1744"
                strokeWidth="2"
                opacity="0.5"
              />
            </g>
          )}
        </svg>
      </div>

      {/* Legend */}
      <div style={legendStyle}>
        {dayPaths.map((dayPath, index) => {
          const showThis = index < 5 || index === dayPaths.length - 1;
          const showArrow = index === 5;

          if (!showThis && !showArrow) return null;

          if (showArrow) {
            return (
              <div key="arrow" style={legendItemStyle}>
                <span style={{ fontSize: "14px", color: "#999" }}>→</span>
              </div>
            );
          }

          return (
            <div key={dayPath.dayStart} style={legendItemStyle}>
              <svg width="20" height="12">
                <line
                  x1="0"
                  y1="6"
                  x2="20"
                  y2="6"
                  stroke={dayPath.stroke}
                  strokeWidth={dayPath.strokeWidth}
                />
              </svg>
              <span>{dayPath.label}</span>
            </div>
          );
        })}

        {/* Forecast legend items */}
        {forecastPaths.length > 0 && (
          <>
            <div style={legendItemStyle}>
              <span style={{ fontSize: "14px", color: "#999" }}>|</span>
            </div>
            {forecastPaths.slice(0, 3).map((forecastPath) => (
              <div
                key={`forecast-legend-${forecastPath.pathId}`}
                style={legendItemStyle}
              >
                <svg width="20" height="12">
                  <line
                    x1="0"
                    y1="6"
                    x2="20"
                    y2="6"
                    stroke={forecastPath.stroke}
                    strokeWidth="2"
                    strokeDasharray="5,5"
                  />
                </svg>
                <span>{forecastPath.label}</span>
              </div>
            ))}
            {forecastPaths.length > 3 && (
              <div style={legendItemStyle}>
                <span style={{ fontSize: "11px", color: "#999" }}>
                  +{forecastPaths.length - 3} more
                </span>
              </div>
            )}
          </>
        )}
      </div>

      {/* Statistics (Today only) */}
      <div style={statsStyle}>


<div style={statItemStyle}>
  <div style={statLabelStyle}>Current (Today)</div>
  <div style={statValueStyle}>{fmt(latest)}</div>
</div>
<div style={statItemStyle}>
  <div style={statLabelStyle}>Avg (Today)</div>
  <div style={statValueStyle}>{fmt(avg)}</div>
</div>
<div style={statItemStyle}>
  <div style={statLabelStyle}>Min (Today)</div>
  <div style={statValueStyle}>{fmt(todayMin)}</div>
</div>
<div style={statItemStyle}>
  <div style={statLabelStyle}>Max (Today)</div>
  <div style={statValueStyle}>{fmt(todayMax)}</div>
</div>
<div style={statItemStyle}>
  <div style={statLabelStyle}>All-Time Min</div>
  <div style={statValueStyle}>{fmt(dataMin)}</div>
</div>
<div style={statItemStyle}>
  <div style={statLabelStyle}>All-Time Max</div>
  <div style={statValueStyle}>{fmt(dataMax)}</div>
</div>

        <div style={statItemStyle}>
          <div style={statLabelStyle}>Total Points</div>
          <div style={statValueStyle}>{dataPoints.length}</div>
        </div>
      </div>



<div style={{ marginTop: "12px", borderTop: "1px solid #eee", paddingTop: "8px" }}>
  <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-start", gap: "8px" }}>

    <button
      onClick={() => setRevealerOpen((v) => !v)}
      style={{ background: "none", border: "1px solid #ddd", borderRadius: "4px", padding: "4px 10px", fontSize: "11px", color: revealerOpen ? "#333" : "#888", cursor: "pointer", display: "flex", alignItems: "center", gap: "6px", flexShrink: 0 }}
    >
      <span>{revealerOpen ? "▾" : "▸"}</span>
      <span>GET requests</span>
    </button>

    {revealerOpen && (
      <pre style={{ flexBasis: "100%", padding: "10px", backgroundColor: "#f5f5f5", borderRadius: "4px", fontSize: "11px", color: "#333", overflowX: "auto", whiteSpace: "pre-wrap", wordBreak: "break-all", margin: 0 }}>
        {[
          `GET ${historyUrl}`,
          apiKey ? `X-API-Key: ${apiKey}` : `X-API-Key: <your api key>`,
          ``,
          `GET ${forecastUrl}`,
          apiKey ? `X-API-Key: ${apiKey}` : `X-API-Key: <your api key>`,
        ].join("\n")}
      </pre>
    )}

    <button
      onClick={() => setResponseRevealerOpen((v) => !v)}
      style={{ background: "none", border: "1px solid #ddd", borderRadius: "4px", padding: "4px 10px", fontSize: "11px", color: responseRevealerOpen ? "#333" : "#888", cursor: "pointer", display: "flex", alignItems: "center", gap: "6px", flexShrink: 0 }}
    >
      <span>{responseRevealerOpen ? "▾" : "▸"}</span>
      <span>GET responses</span>
    </button>

    {responseRevealerOpen && (
      <pre style={{ flexBasis: "100%", padding: "10px", backgroundColor: "#f0f4ff", borderRadius: "4px", fontSize: "11px", color: "#333", overflowX: "auto", whiteSpace: "pre-wrap", wordBreak: "break-all", margin: 0 }}>
        {data ? JSON.stringify(data, null, 2) : "No response data yet."}
      </pre>
    )}

  </div>
</div>



    </div>
  );
}
