import React, { useState, useEffect } from "react";
import { useLiveData } from "../util/LiveDataContext";
/**
 * PingMiniChart - Small inline sparkline chart for PingCard
 * Displays ping data aligned to local time (midnight to midnight) with:
 * - Shaded area: min to max spread for each day
 * - White line: average ping time
 * - Different colors for today, yesterday, and previous days
 * 
 * @param {string} signalId - The signal UUID
 * @param {string} host - The host being pinged
 * @param {string} timestep - Timestep text (default "10m")
 * @param {boolean} enabled - Whether to fetch and render the chart (default true)
 * @param {number} maxAgeDays - Number of days of history to fetch (default 7)
 */
export default function PingMiniChart(props) {
  const { 
    signalId, 
    host,
    timestep = "10m", 
    enabled = true,
    maxAgeDays = 7 
  } = props;
  const { isFetchingAllowed } = useLiveData();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!enabled || !signalId || !host) return;
    if (!isFetchingAllowed) {return;}
    fetchMiniData();
  }, [signalId, host, timestep, enabled, maxAgeDays]);

  const fetchMiniData = async () => {
    setLoading(true);

    try {
      // Construct the history URL for ping data
      const cleanHost = host.replace(/\./g, "-").toLowerCase();
      const url = `https://stackr.ca/history/${signalId}-snapshot-ping-${cleanHost}-${timestep}-maxage-${maxAgeDays}d.json`;
      
      // Fetch with a short timeout for performance
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000); // 3 second timeout
      
      const response = await fetch(url, { 
        method: 'GET',
        signal: controller.signal 
      });
      
      clearTimeout(timeoutId);
      
      if (!response.ok) {
        setLoading(false);
        return;
      }

      const json = await response.json();
      
      if (json.thingReport && json.thingReport.history) {
        setData(json.thingReport.history);
      }
      
      setLoading(false);
    } catch (err) {
      // Silently fail for mini charts
      setLoading(false);
    }
  };

  // Parse ping data string to extract min/avg/max
  const parsePingData = (dataString) => {
    const match = dataString.match(/rtt min\/avg\/max\/mdev = ([\d.]+)\/([\d.]+)\/([\d.]+)\/([\d.]+) ms/);
    if (match) {
      return {
        min: parseFloat(match[1]),
        avg: parseFloat(match[2]),
        max: parseFloat(match[3]),
        mdev: parseFloat(match[4])
      };
    }
    return null;
  };

  if (!enabled) {
    return null;
  }

  if (!data || data.length === 0) {
    return null;
  }

  // Parse and prepare data with timestamps and ping values
  const dataPoints = data.map(d => {
    const pingData = parsePingData(d.event.data);
    if (!pingData) return null;
    
    const timestamp = new Date(d.eventAt).getTime();
    return {
      min: pingData.min,
      avg: pingData.avg,
      max: pingData.max,
      timestamp
    };
  }).filter(d => d !== null && !isNaN(d.timestamp));

  if (dataPoints.length === 0) return null;

  // Get today's date boundaries in local time
  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

  // Group data points by day
  const dayGroups = {};
  dataPoints.forEach(point => {
    const pointDate = new Date(point.timestamp);
    const dayStart = new Date(pointDate.getFullYear(), pointDate.getMonth(), pointDate.getDate()).getTime();
    
    if (!dayGroups[dayStart]) {
      dayGroups[dayStart] = [];
    }
    dayGroups[dayStart].push(point);
  });

  // Sort days (most recent first)
  const sortedDays = Object.keys(dayGroups).map(Number).sort((a, b) => b - a);
  
  if (sortedDays.length === 0) return null;

  // Calculate min/max across all data for consistent scaling
  const allMins = dataPoints.map(d => d.min);
  const allMaxs = dataPoints.map(d => d.max);
  const dataMin = Math.min(...allMins);
  const dataMax = Math.max(...allMaxs);
  
  // Add padding to handle zero or small ranges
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
  const width = 100;
  const height = 30;
  const msPerDay = 24 * 60 * 60 * 1000;

  // Generate paths for each day
  const dayPaths = sortedDays.map((dayStart) => {
    const points = dayGroups[dayStart];
    
    // Calculate time offset within the day (0-24 hours)
    const pathPoints = points.map(point => {
      const msIntoDay = point.timestamp - dayStart;
      const x = (msIntoDay / msPerDay) * width;
      const yMin = height - ((point.min - minWithPadding) / range) * height;
      const yAvg = height - ((point.avg - minWithPadding) / range) * height;
      const yMax = height - ((point.max - minWithPadding) / range) * height;
      return { x, yMin, yAvg, yMax };
    });

    // Sort by x position
    pathPoints.sort((a, b) => a.x - b.x);

    if (pathPoints.length === 0) return null;

    // Determine color based on day
    let fillColor, strokeWidth;
    
    if (dayStart === todayMidnight) {
      // Today - red
      fillColor = "rgba(244, 67, 54, 0.4)";
      strokeWidth = 2.5; //1.5;
    } else if (dayStart === todayMidnight - msPerDay) {
      // Yesterday - black
      fillColor = "rgba(0, 0, 0, 0.3)";
      strokeWidth = 1.5;
    } else {
      // Previous days - progressively lighter grey
      const daysAgo = Math.floor((todayMidnight - dayStart) / msPerDay);
      const greyValue = Math.min(50 + (daysAgo - 1) * 30, 200);
      fillColor = `rgba(${greyValue}, ${greyValue}, ${greyValue}, 0.3)`;
      strokeWidth = 1.2;
    }

    // Create area path (min to max)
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
    
    areaPathParts.push("Z");
    const areaPath = areaPathParts.join("");

    // Create average line path
    const avgPath = `M ${pathPoints.map(p => `${p.x},${p.yAvg}`).join(" L ")}`;

    // Check if we need a dotted line to "now" (only for today)
    let dottedAreaPath = null;
    let dottedAvgPath = null;
    if (dayStart === todayMidnight) {
      const latestPoint = pathPoints[pathPoints.length - 1];
      const nowMs = now.getTime();
      const msIntoToday = nowMs - todayMidnight;
      const nowX = (msIntoToday / msPerDay) * width;
      
      // Only draw dotted line if latest data is before now
      if (latestPoint.x < nowX && nowX <= width) {
        dottedAreaPath = `
          M ${latestPoint.x},${latestPoint.yMax}
          L ${nowX},${latestPoint.yMax}
          L ${nowX},${latestPoint.yMin}
          L ${latestPoint.x},${latestPoint.yMin}
          Z
        `;
        dottedAvgPath = `M ${latestPoint.x},${latestPoint.yAvg} L ${nowX},${latestPoint.yAvg}`;
      }
    }

    return {
      areaPath,
      avgPath,
      dottedAreaPath,
      dottedAvgPath,
      fillColor,
      strokeWidth,
      dayStart
    };
  }).filter(d => d !== null);

  return (
    <div style={{
      position: "absolute",
      bottom: "4px",
      right: "4px",
      width: "100px",
      height: "30px",
      opacity: 0.8,
      pointerEvents: "none",
    }}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{
          width: "100%",
          height: "100%",
        }}
      >
        {/* Render all day paths (oldest to newest, so today is on top) */}
        {dayPaths.reverse().map((dayPath, index) => (
          <g key={index}>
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
                strokeDasharray="2,2"
              />

            )}

*/}
          </g>
        ))}
      </svg>
    </div>
  );
}
