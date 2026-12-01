import React, { useState, useEffect } from "react";
import { useLiveData } from "../util/LiveDataContext";
import { useHistoryData } from "../util/useHistoryData";

import { parsePeriod } from "stack-js/src/util/time.js";

/**
 * MiniChart - Small inline sparkline chart for KeyValueCard
 * Displays data aligned to local time (midnight to midnight) with:
 * - Red line: today's data
 * - Black line: yesterday's data
 * - Grey lines: previous days (progressively lighter)
 *
 * @param {string} signalId - The signal UUID
 * @param {string} collection - Collection name (e.g., "transducers", "temperature")
 * @param {string} itemKey - The specific key being charted
 * @param {string} timestep - Timestep text (default "30m")
 * @param {boolean} enabled - Whether to fetch and render the chart (default true)
 * @param {number} maxAgeDays - Number of days of history to fetch (default 7)
 */
export default function MiniChart(props) {
  const {
    signalId,
    collection,
    itemKey,
    timestep = "30m",
    timeWindow = "1d",
    enabled = true,
    maxAgeDays = 14,
    size = "normal",
  } = props;

  const { isFetchingAllowed } = useLiveData();

  const { data, loading } = useHistoryData({
    signalId,
    collection,
    itemKey,
    timestep,
    maxAgeDays,
    isFetchingAllowed,
  });

  // Adjust chart dimensions based on size
  const dimensions = {
    small: { width: 70, height: 20 },
    normal: { width: 100, height: 30 },
    large: { width: 130, height: 40 },
  };

  const { width, height } = dimensions[size] || dimensions.normal;

  const msPerWindow = parsePeriod(timeWindow || "1d");

  if (!enabled) {
    return null;
  }

  if (!data || data.length === 0) {
    return null;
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

  if (dataPoints.length === 0) return null;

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
/*
  dataPoints.forEach((point) => {
    const windowStart = Math.floor(point.timestamp / msPerWindow) * msPerWindow;
    if (!dayGroups[windowStart]) dayGroups[windowStart] = [];
    dayGroups[windowStart].push(point);
  });
*/
dataPoints.forEach((point) => {
  const d = new Date(point.timestamp);
  const localMidnight = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const msFromMidnight = point.timestamp - localMidnight;
  const windowStart = localMidnight + Math.floor(msFromMidnight / msPerWindow) * msPerWindow;
  if (!dayGroups[windowStart]) dayGroups[windowStart] = [];
  dayGroups[windowStart].push(point);
});


  // Sort days (most recent first)
  const sortedDays = Object.keys(dayGroups)
    .map(Number)
    .sort((a, b) => b - a);


  if (sortedDays.length === 0) return null;

  // Calculate min/max across all data for consistent scaling
  const allValues = dataPoints.map((d) => d.value);
  const dataMin = Math.min(...allValues);
  const dataMax = Math.max(...allValues);

  // Add padding to handle zero or small ranges (similar to HistoryChart)
  let minWithPadding, maxWithPadding;

  if (dataMin === dataMax) {
    // All values are the same - add small buffer
    const buffer = Math.abs(dataMin) * 0.1 || 1;
    minWithPadding = dataMin - buffer;
    maxWithPadding = dataMax + buffer;
  } else {
    // Add 5% padding on each side
    const dataRange = dataMax - dataMin;
    const padding = dataRange * 0.05;
    minWithPadding = dataMin - padding;
    maxWithPadding = dataMax + padding;
  }

  const range = maxWithPadding - minWithPadding;

  // Chart dimensions
  //const width = 100;
  //const height = 30;

  // X-axis represents 24 hours (midnight to midnight)

  //const msPerDay = 24 * 60 * 60 * 1000;

  // Generate paths for each day
  const dayPaths = sortedDays
    .map((dayStart, index) => {
      const points = dayGroups[dayStart];

      // Calculate time offset within the day (0-24 hours)
      const pathPoints = points.map((point) => {
        /*
const msIntoDay = point.timestamp - dayStart;
      const x = (msIntoDay / msPerWindow) * width;
*/
        const msIntoWindow = point.timestamp - dayStart;
        const x = (msIntoWindow / msPerWindow) * width;

        const y = height - ((point.value - minWithPadding) / range) * height;
        return { x, y, value: point.value };
      });

      // Sort by x position
      pathPoints.sort((a, b) => a.x - b.x);

console.log("MiniChart sample x", pathPoints[0]?.x, "width", width, "msPerWindow", msPerWindow);

      if (pathPoints.length === 0) return null;
/*
      // Determine color based on day
      let stroke, strokeWidth;
      if (dayStart === todayMidnight) {
        // Today - red
        stroke = "#f44336";
        strokeWidth = 2.5; //1.5;
      } else if (dayStart === todayMidnight - msPerWindow) {
        // Yesterday - black
        stroke = "#000000";
        strokeWidth = 1.5;
      } else {
        // Previous days - progressively lighter grey
        const daysAgo = Math.floor((todayMidnight - dayStart) / msPerWindow);
        const greyValue = Math.min(50 + (daysAgo - 1) * 30, 200); // 50, 80, 110, 140, 170, 200
        stroke = `rgb(${greyValue}, ${greyValue}, ${greyValue})`;
        strokeWidth = 1.2;
      }
*/


/*
const currentWindowStart = Math.floor(now.getTime() / msPerWindow) * msPerWindow;
const previousWindowStart = currentWindowStart - msPerWindow;
*/
const localMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
const currentWindowStart = localMidnight + Math.floor((now.getTime() - localMidnight) / msPerWindow) * msPerWindow;
const previousWindowStart = currentWindowStart - msPerWindow;


let stroke, strokeWidth, label;
if (dayStart === currentWindowStart) {
  stroke = "#f44336";
  strokeWidth = 2.5;
//  label = "Current";
} else if (dayStart === previousWindowStart) {
  stroke = "#000000";
  strokeWidth = 1.5;
//  label = "Previous";
} else {
  const periodsAgo = Math.floor((currentWindowStart - dayStart) / msPerWindow);
  const greyValue = Math.min(50 + (periodsAgo - 1) * 30, 200);
  stroke = `rgb(${greyValue}, ${greyValue}, ${greyValue})`;
  strokeWidth = 1.2;
  const date = new Date(dayStart);
//  label = `${date.getMonth() + 1}/${date.getDate()} ${date.getHours().toString().padStart(2,"0")}:${date.getMinutes().toString().padStart(2,"0")}`;
}







      // Create path
      const path = `M ${pathPoints.map((p) => `${p.x},${p.y}`).join(" L ")}`;

      // Check if we need a dotted line to "now" (only for today)
      let dottedPath = null;
      if (dayStart === todayMidnight) {
        const latestPoint = pathPoints[pathPoints.length - 1];
        const nowMs = now.getTime();
        const msIntoToday = nowMs - todayMidnight;
        const nowX = (msIntoToday / msPerWindow) * width;

        // Only draw dotted line if latest data is before now
        if (latestPoint.x < nowX && nowX <= width) {
          dottedPath = `M ${latestPoint.x},${latestPoint.y} L ${nowX},${latestPoint.y}`;
        }
      }

      return {
        path,
        dottedPath,
        stroke,
        strokeWidth,
        dayStart,
      };
    })
    .filter((d) => d !== null);


//console.log("MiniChart dayPaths", dayPaths.length, "sortedDays", sortedDays.length)


  return (
    <div
      style={{
        position: "absolute",
        bottom: "4px",
        right: "4px",
        //      width: "100px",
        //      height: "30px",
        width: `${width}px`,
        height: `${height}px`,
        opacity: 0.5,
        pointerEvents: "none",
      }}
    >
      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{
          width: "100%",
          height: "100%",
        }}
      >
        {/* Render all day paths (oldest to newest, so today is on top) */}
        {dayPaths.reverse().map((dayPath, index) => (
          <g key={dayPath.dayStart}>
            {/* Solid line for actual data */}
            <path
              d={dayPath.path}
              fill="none"
              stroke={dayPath.stroke}
              strokeWidth={dayPath.strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Dotted line from latest data to "now" (only for today) */}
            {dayPath.dottedPath && (
              <path
                d={dayPath.dottedPath}
                fill="none"
                stroke={dayPath.stroke}
                strokeWidth={dayPath.strokeWidth}
                strokeLinecap="round"
                strokeDasharray="2,2"
              />
            )}
          </g>
        ))}
      </svg>
    </div>
  );
}
