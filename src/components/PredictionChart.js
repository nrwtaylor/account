import React, { useState, useEffect, useCallback } from "react";

import { useLiveData } from "../util/LiveDataContext";
import { useHistoryData } from "../util/useHistoryData";
import { calculateYAxisTicks } from "../util/chart";

import { useSubscriber } from "./../util/SubscriberContext";


import LoadingIndicator from "./LoadingIndicator";


const BASE_URL = "https://stackr.ca";

/**
 * Parse subject string to extract uuid, key, model, interval, horizon
 * Subject format: "{uuid}-{key} {model} {horizon}"
 * Example: "cb716a10-9746-4587-adf3-1dcdf836e667-btc leicestershire-binary-v1-15m-experimental fixed-15m"
 */
function parseSubject(subject) {
  if (!subject) return null;

  const spaceIdx = subject.indexOf(" ");
  if (spaceIdx === -1) return null;

  const signalPart = subject.substring(0, spaceIdx); // "{uuid}-{key}"
  const remainder = subject.substring(spaceIdx + 1);  // "{model} {horizon}"

  // Extract UUID (8-4-4-4-12)
  const uuidMatch = signalPart.match(/^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})-(.+)$/i);
  if (!uuidMatch) return null;

  const uuid = uuidMatch[1];
  const key = uuidMatch[2];

  const parts = remainder.split(" ");
  const model = parts[0] || null;
  const horizon = parts[1] || "fixed-15m";

  // Detect model type
  const modelType = model?.includes("distribution") ? "distribution" : "binary";

  // Extract prediction interval from model string e.g. "15m"
  const intervalMatch = model?.match(/(\d+m)/);
  const predictionInterval = intervalMatch ? intervalMatch[1] : "15m";

  return { uuid, key, model, modelType, predictionInterval, horizon };
}

function buildPostUrl(uuid, key) {

  const strippedKey = key.replace(/^snapshot-/, "");
  return `${BASE_URL}/futurity/${uuid}-snapshot-${strippedKey}`;

//  return `${BASE_URL}/prediction/${uuid}-snapshot-${key}`;
}

function buildPostBody(model, predictionInterval, binSchema) {
  return {
    model,
    predictionInterval,
    bins: binSchema ?? { mode: "relative", step: null },
    includePaths: true,
    aggregation: "end",
    timeZone: "UTC",
  };
}

/**
 * PredictionChart - Display forecast paths from prediction endpoint
 * SVG-based, analogous to HistoryChart.
 * X-axis: time-relative, from historicalPattern start to intervalEnd.
 * Paths colored green=higher, red=lower, opacity by similarity.
 */
export default function PredictionChart(props) {
  //const { message, onClose } = props;
const { message, onClose, signalId, collection = "Sensors", itemKey } = props;

  const { liveDataTick, isFetchingAllowed } = useLiveData();

const {apiKey, token} = useSubscriber();



  const [predictionData, setPredictionData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

const [revealerOpen, setRevealerOpen] = useState(false);
const [responseRevealerOpen, setResponseRevealerOpen] = useState(false);
  const parsed = parseSubject(message?.subject);

/*
const { data: historyData, loading: historyLoading } = useHistoryData({
  signalId,
  collection,
  itemKey,
  timestep: "1m",
  maxAgeDays: 1,
  isFetchingAllowed,
});
*/

const { data: historyData, loading: historyLoading } = useHistoryData({
  signalId: parsed?.uuid,
  collection: "Sensors",
  //itemKey: parsed?.key,
  itemKey: parsed?.key.replace(/^snapshot-/, ""),  // "btc"
  timestep: "1m",
  maxAgeDays: 1,
//  isFetchingAllowed,
});


/*
const { data, loading, error } = useHistoryData({
  signalId, collection, itemKey, timestep, maxAgeDays,
  isFetchingAllowed,
});
*/


console.log("PredictionChart parsed", parsed);
console.log("PredictionChart props", { signalId, collection, itemKey });
console.log("PredictionChart historyLoading", historyLoading, "loading", loading);

const normalizeDistributionResponse = (raw) => {
  const dist = raw.distribution.distribution;
  const forecastPaths = raw.distribution.forecastPaths; // ← lives inside raw.distribution
  const lower = dist.find(d => d.label === "lower");
  const higher = dist.find(d => d.label === "higher");
  const winningBin = (higher?.probability ?? 0) >= (lower?.probability ?? 0) ? higher : lower;
  const prediction = winningBin?.label ?? "lower";
  const probability = winningBin?.probability ?? 0;

  return {
    prediction: {
      forecastAt:  raw.distribution.generatedAt,
      intervalStart: raw.distribution.intervalStart,
      intervalEnd: raw.distribution.intervalEnd,
      startValue: raw.distribution.startValue,
      currentValue: raw.distribution.currentValue,
      prediction,
      probability,
      confidence: {
        patternMatch: probability,
        pathAgreement: probability,
        pathConfidence: probability,
        fused: probability,
      },
      paths: forecastPaths.map(p => ({
        pathId: p.pathId,
        similarity: p.similarity,
        recencySimilarity: p.recencySimilarity,
        weight: 1,
        endValue: p.events?.at(-1)?.event ?? null,
        vote: p.vote,
        normalizedWeight: 1 / raw.distribution.totalPaths,
      })),
      pathMeta: {
        total: raw.distribution.totalPaths,
        higherCount: higher?.weightSum ?? 0,
        lowerCount: lower?.weightSum ?? 0,
        selectedPathIndex: 0,
      },
      updatedAt: raw.distribution.generatedAt,
    },
    forecastPaths: forecastPaths.map(p => ({
      pathId: p.pathId,
      similarity: p.similarity,
      recencySimilarity: p.recencySimilarity,
      vote: p.vote,
      historicalPattern: p.historicalPattern ?? null,
      events: p.events ?? [],
    })),
  };
};

const derpormalizeDistributionResponse = (raw) => {
  console.log("normalizeDistributionResponse raw", raw);
  console.log("normalizeDistributionResponse forecastPaths", raw.distribution.forecastPaths);

 // const dist = raw.distribution;
  const dist = raw.distribution.distribution; // ← nested array
  const lower = dist.find(d => d.label === "lower");
  const higher = dist.find(d => d.label === "higher");
  const winningBin = (higher?.probability ?? 0) >= (lower?.probability ?? 0) ? higher : lower;
  const prediction = winningBin?.label ?? "lower";
  const probability = winningBin?.probability ?? 0;

  return {
    prediction: {
      forecastAt: raw.generatedAt,
      intervalStart: raw.intervalStart,
      intervalEnd: raw.intervalEnd,
      startValue: raw.startValue,
      currentValue: raw.currentValue,
      prediction,
      probability,
      confidence: {
        patternMatch: probability,
        pathAgreement: probability,
        pathConfidence: probability,
        fused: probability,
      },
      paths: raw.forecastPaths.map(p => ({
        pathId: p.pathId,
        similarity: p.similarity,
        recencySimilarity: p.recencySimilarity,
        weight: 1,
        endValue: p.events?.at(-1)?.event ?? null,
        vote: p.vote,
        normalizedWeight: 1 / raw.totalPaths,
      })),
      pathMeta: {
        total: raw.totalPaths,
        higherCount: higher?.weightSum ?? 0,
        lowerCount: lower?.weightSum ?? 0,
        selectedPathIndex: 0,
      },
      updatedAt: raw.generatedAt,
    },
    forecastPaths: raw.forecastPaths.map(p => ({
      pathId: p.pathId,
      similarity: p.similarity,
      recencySimilarity: p.recencySimilarity,
      vote: p.vote,
      historicalPattern: p.historicalPattern ?? null,
      events: p.events ?? [],
    })),
  };
};

const fetchPrediction = useCallback(async () => {
  console.log("fetchPrediction called", { parsed, isFetchingAllowed });
  if (!parsed) return;
  setError(null);
  try {
    let res;
    let json;

    if (parsed.modelType === "distribution") {
      const url = buildPostUrl(parsed.uuid, parsed.key);
      const body = buildPostBody(parsed.model, parsed.predictionInterval, predictionData?.prediction?.binSchema);
      res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json","x-api-key":apiKey },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(`Prediction fetch failed: ${res.status}`);
      const raw = await res.json();
      json = normalizeDistributionResponse(raw);

    } else {
      const url = `${BASE_URL}/futurity/${parsed.uuid}-snapshot-${parsed.key}-model-${parsed.model}-${parsed.horizon}-includepaths.json`;
      console.log("PredictionChart url binary", url);
//      res = await fetch(url);

res = await fetch(url, {
  headers: {
    'x-api-key': apiKey
  }
});

      console.log("PredictionChart url res", res);
      if (!res.ok) throw new Error(`Prediction fetch failed: ${res.status}`);
      json = await res.json();
    }

    setPredictionData(json);
  } catch (err) {
    console.error("PredictionChart fetch error:", err);
    setError(err.message);
  } finally {
    setLoading(false);
  }
}, [parsed?.uuid, parsed?.key, parsed?.model, parsed?.modelType]);

const derpderpfetchPrediction = useCallback(async () => {

  console.log("fetchPrediction called", { parsed, isFetchingAllowed });

//  if (!parsed || !isFetchingAllowed) return;
  if (!parsed) return;


  setError(null);

  try {
    let res;
    if (parsed.modelType === "distribution") {
      const url = buildPostUrl(parsed.uuid, parsed.key);
//      const body = buildPostBody(parsed.model, parsed.predictionInterval);
const body = buildPostBody(parsed.model, parsed.predictionInterval, predictionData?.prediction?.binSchema);
      res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    } else {
      // binary — GET with -includepaths suffix
//      const url = `${BASE_URL}/prediction/${parsed.uuid}-snapshot-${parsed.key}-includepaths.json`;
//const url = `${BASE_URL}/prediction/${signalId}-snapshot-${itemKey}-model-${parsed.model}-${parsed.horizon}-includepaths.json`; 

const url = `${BASE_URL}/futurity/${parsed.uuid}-snapshot-${parsed.key}-model-${parsed.model}-${parsed.horizon}-includepaths.json`;

console.log("PredictionChart url binary", url);
   //  res = await fetch(url);

res = await fetch(url, {
  headers: {
    'x-api-key': apiKey
  }
});

console.log("PredictionChart url res", res);
    }

    if (!res.ok) throw new Error(`Prediction fetch failed: ${res.status}`);
    const json = await res.json();
    setPredictionData(json);
  } catch (err) {
    console.error("PredictionChart fetch error:", err);
    setError(err.message);
  } finally {
    setLoading(false);
  }
//}, [parsed?.uuid, parsed?.key, parsed?.model, parsed?.modelType, isFetchingAllowed]);
}, [parsed?.uuid, parsed?.key, parsed?.model, parsed?.modelType]);

  // Initial fetch
  useEffect(() => {
    setLoading(true);
    fetchPrediction();
  }, [fetchPrediction]);

  // Live data refresh
  useEffect(() => {
    if (liveDataTick && !loading) {
      fetchPrediction();
    }
  }, [liveDataTick]);

  // — Styles (mirrors HistoryChart) —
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

  const chartContainerStyle = {
    position: "relative",
    width: "100%",
    height: isMobile ? "150px" : "300px",
    backgroundColor: "#fafafa",
    borderRadius: "4px",
    padding: isMobile ? "4px" : "8px",
  };

  const infoStyle = {
    display: "flex",
    gap: "16px",
    flexWrap: "wrap",
    marginTop: "8px",
    fontSize: "12px",
    color: "#666",
  };

  const infoItemStyle = {
    display: "flex",
    flexDirection: "column",
  };

  const infoLabelStyle = {
    fontSize: "10px",
    color: "#999",
    textTransform: "uppercase",
  };

  const infoValueStyle = (color) => ({
    fontSize: "14px",
    fontWeight: "600",
    color: color || "#333",
  });

  const CloseButton = () => (
    <button
      onClick={onClose}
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

  if (!parsed) {
    return (
      <div style={containerStyle}>
        <div style={{ color: "#d32f2f", fontSize: "13px" }}>
          Could not parse prediction subject.
        </div>
      </div>
    );
  }

  if (loading || historyLoading) {
    return (
      <div style={containerStyle}>
        <LoadingIndicator minHeight="200px" />
      </div>
    );
  }

  if (error) {
    return (
      <div style={containerStyle}>
        <div style={headerStyle}>
          <div style={titleStyle}>Prediction — {parsed.key}</div>
          {onClose && <CloseButton />}
        </div>
        <div style={{ color: "#d32f2f", padding: "20px", textAlign: "center" }}>
          {error}
        </div>
      </div>
    );
  }

  // — Extract prediction fields —
  const prediction = predictionData?.prediction;
  const forecastPaths = predictionData?.forecastPaths || [];

  if (!prediction || !forecastPaths.length) {
    return (
      <div style={containerStyle}>
        <div style={headerStyle}>
          <div style={titleStyle}>Prediction — {parsed.key}</div>
          {onClose && <CloseButton />}
        </div>
        <div style={{ color: "#999", padding: "20px", textAlign: "center" }}>
          No prediction data available.
        </div>
      </div>
    );
  }

  const intervalStart = new Date(prediction.intervalStart).getTime();
  const intervalEnd = new Date(prediction.intervalEnd).getTime();
  const forecastAt = new Date(prediction.forecastAt).getTime();
  const now = Date.now();

  // — Determine x-axis range from historicalPattern —
/*
  let xMin = intervalStart;
  forecastPaths.forEach((path) => {
    if (path.historicalPattern?.length) {
      const t = new Date(path.historicalPattern[0].eventAt).getTime();
      if (t < xMin) xMin = t;
    }
  });
*/

const intervalMs = parseInt(parsed.predictionInterval) * 60 * 1000; // e.g. "15m" → 900000ms

let xMin = intervalStart;
let hasHistoricalPatterns = false;

forecastPaths.forEach((path) => {
  if (path.historicalPattern?.length) {
    hasHistoricalPatterns = true;
    const t = new Date(path.historicalPattern[0].eventAt).getTime();
    if (t < xMin) xMin = t;
  }
});

if (!hasHistoricalPatterns) {
  xMin = intervalStart - 10 * intervalMs;
}



  const xMax = intervalEnd;
  const xRange = xMax - xMin;

  // — Collect all values for y-axis —
  const allValues = [];
/*
  forecastPaths.forEach((path) => {
    path.historicalPattern?.forEach((e) => {
      const v = typeof e.event === "string" ? parseFloat(e.event) : e.event;
      if (!isNaN(v)) allValues.push(v);
    });
    path.events?.forEach((e) => {
      const v = typeof e.event === "string" ? parseFloat(e.event) : e.event;
      if (!isNaN(v)) allValues.push(v);
    });
  });
*/
/*
forecastPaths.forEach((path) => {
  path.events?.forEach((e) => {
    const v = typeof e.event === "string" ? parseFloat(e.event) : e.event;
    if (!isNaN(v)) allValues.push(v);
  });
});
*/
/*
forecastPaths.forEach((path) => {
  path.events?.forEach((e) => {
    const t = new Date(e.eventAt).getTime();
    const v = typeof e.event === "string" ? parseFloat(e.event) : e.event;
    if (!isNaN(v) && t >= xMin && t <= xMax) allValues.push(v);
  });
});
*/


forecastPaths.forEach((path) => {
  path.events?.forEach((e) => {
    const t = new Date(e.eventAt).getTime();
    const v = typeof e.event === "string" ? parseFloat(e.event) : e.event;
    if (!isNaN(v) && t <= xMax) allValues.push(v);
  });
});



  if (prediction.startValue) allValues.push(prediction.startValue);
  if (prediction.currentValue) allValues.push(prediction.currentValue);

/*
historyData?.forEach((d) => {
  const v = typeof d.event === "string" ? parseFloat(d.event) : d.event;
  if (!isNaN(v)) allValues.push(v);
});
*/

historyData?.forEach((d) => {
  const t = new Date(d.eventAt).getTime();
  const v = typeof d.event === "string" ? parseFloat(d.event) : d.event;
  if (!isNaN(v) && t >= xMin && t <= xMax) allValues.push(v);
});

  if (allValues.length === 0) {
    return (
      <div style={containerStyle}>
        <div style={{ color: "#999", padding: "20px", textAlign: "center" }}>
          No plottable values.
        </div>
      </div>
    );
  }
/*
  const dataMin = Math.min(...allValues);
  const dataMax = Math.max(...allValues);
*/

/*
  // Add 5% padding
  const yMin = dataMin - dataRange * 0.05;
  const yMax = dataMax + dataRange * 0.05;
  const yRange = yMax - yMin;
*/

const dataMin = Math.min(...allValues);
const dataMax = Math.max(...allValues);
  const dataRange = dataMax - dataMin || 1;


const yAxis = calculateYAxisTicks(dataMin, dataMax);
const yMin = yAxis.min;
const yMax = yAxis.max;
const yRange = yMax - yMin;
const decimals = yAxis.interval < 1 ? Math.max(0, -Math.floor(Math.log10(yAxis.interval))) : 0;


  // — SVG dimensions —
  const chartWidth = 800;
  const chartHeight = 250;
  const yAxisWidth = 60;

  const toX = (ms) => yAxisWidth + ((ms - xMin) / xRange) * chartWidth;
  const toY = (val) => chartHeight - ((val - yMin) / yRange) * chartHeight;

  // — Y-axis ticks —
  const tickCount = 5;
  const tickInterval = dataRange / (tickCount - 1);
  const yTicks = [];
  for (let i = 0; i < tickCount; i++) {
    yTicks.push(dataMin + i * tickInterval);
  }

  // — Max similarity for opacity scaling —
  const maxSimilarity = Math.max(...forecastPaths.map((p) => p.similarity ?? 0));

  const pathOpacity = (similarity) => {
    if (!maxSimilarity) return 0.5;
    const rel = similarity / maxSimilarity;
    return Math.max(0.2, 0.3 + rel * 0.7);
  };

  // — Time labels (relative markers) —
  const timeMarkers = [];
  const durationMs = xMax - xMin;
  const stepMs =
    durationMs <= 30 * 60000 ? 5 * 60000 :
    durationMs <= 60 * 60000 ? 10 * 60000 :
    durationMs <= 120 * 60000 ? 15 * 60000 :
    30 * 60000;

  const firstMarker = Math.ceil(xMin / stepMs) * stepMs;
  for (let t = firstMarker; t <= xMax; t += stepMs) {
/*
    const d = new Date(t);
    timeMarkers.push({
      x: toX(t),
      label: `${d.getUTCHours().toString().padStart(2, "0")}:${d.getUTCMinutes().toString().padStart(2, "0")}`,
    });
*/

const d = new Date(t);
timeMarkers.push({
  x: toX(t),
  label: `${d.getHours().toString().padStart(2, "0")}:${d.getMinutes().toString().padStart(2, "0")}`,
});

  }

  // — Prediction direction color —
  const predColor = prediction.prediction === "higher" ? "#4CAF50" : "#f44336";

  return (
    <div style={containerStyle}>
      <div style={headerStyle}>
        <div style={titleStyle}>
         Prediction — {parsed.key.toUpperCase()} ({parsed.predictionInterval})
        </div>
        {onClose && <CloseButton />}
      </div>
{/*PredictionChart message
{JSON.stringify(message, null, 2)}*/}
      {/* Info row */}
      <div style={infoStyle}>
        <div style={infoItemStyle}>
          <div style={infoLabelStyle}>Prediction</div>
          <div style={infoValueStyle(predColor)}>
            {prediction.prediction?.toUpperCase()}
          </div>
        </div>
        <div style={infoItemStyle}>
          <div style={infoLabelStyle}>Probability</div>
          <div style={infoValueStyle()}>
            {(prediction.probability * 100).toFixed(1)}%
          </div>
        </div>
        <div style={infoItemStyle}>
          <div style={infoLabelStyle}>Confidence</div>
          <div style={infoValueStyle()}>
            {prediction.confidence?.fused != null
              ? (prediction.confidence.fused * 100).toFixed(1) + "%"
              : "—"}
          </div>
        </div>
        <div style={infoItemStyle}>
          <div style={infoLabelStyle}>Interval</div>
          <div style={infoValueStyle()}>
            {new Date(prediction.intervalStart).toLocaleTimeString()} →{" "}
            {new Date(prediction.intervalEnd).toLocaleTimeString()}
          </div>
        </div>
        <div style={infoItemStyle}>
          <div style={infoLabelStyle}>Start Value</div>
          <div style={infoValueStyle()}>{prediction.startValue?.toFixed(2)}</div>
        </div>
        <div style={infoItemStyle}>
          <div style={infoLabelStyle}>Current</div>
          <div style={infoValueStyle()}>{prediction.currentValue?.toFixed(2)}</div>
        </div>
      </div>

      {/* Chart */}
      <div style={chartContainerStyle}>
        <svg
          viewBox={`0 0 ${yAxisWidth + chartWidth} ${chartHeight + 30}`}
          style={{ width: "100%", height: "100%" }}
        >
          {/* Y-axis ticks */}
{yAxis.ticks.map((tick, i) => {
  const y = toY(tick);
  return (
    <g key={i}>
      <line x1={yAxisWidth - 4} y1={y} x2={yAxisWidth} y2={y} stroke="#aaa" strokeWidth="1" />
      <text x={yAxisWidth - 6} y={y} textAnchor="end" alignmentBaseline="middle" fontSize="9" fill="#888">
        {tick.toFixed(decimals)}
      </text>
    </g>
  );
})}

{yAxis.ticks.map((tick, i) => (
  <line key={`hg-${i}`} x1={yAxisWidth} y1={toY(tick)} x2={yAxisWidth + chartWidth} y2={toY(tick)}
    stroke="#e8e8e8" strokeWidth="1" />
))}

          {/* Horizontal grid lines */}

          {/* Time label grid lines */}
          {timeMarkers.map((m, i) => (
            <g key={`tm-${i}`}>
              <line x1={m.x} y1={0} x2={m.x} y2={chartHeight} stroke="#e8e8e8" strokeWidth="1" strokeDasharray="2,2" />
              <text x={m.x} y={chartHeight + 14} textAnchor="middle" fontSize="9" fill="#aaa">{m.label}</text>
            </g>
          ))}



{/* Live history line */}
{(() => {
  const historyPts = (historyData ?? [])
    .filter((d) => {
      const t = new Date(d.eventAt).getTime();
      return t >= xMin && t <= xMax;
    })
    .map((d) => {
      const t = new Date(d.eventAt).getTime();
      const v = typeof d.event === "string" ? parseFloat(d.event) : d.event;
      return { x: toX(t), y: toY(v) };
    })
    .filter((p) => !isNaN(p.x) && !isNaN(p.y));

  if (historyPts.length < 2) return null;

  const d = `M ${historyPts.map((p) => `${p.x},${p.y}`).join(" L ")}`;
  return (
    <path
      d={d}
      fill="none"
      stroke="#111"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity="1"
    />
  );
})()}





          {/* Historical pattern lines (behind forecast) */}
          {forecastPaths.map((path, pi) => {
            if (!path.historicalPattern?.length) return null;
            const pts = path.historicalPattern
              .map((e) => {
                const t = new Date(e.eventAt).getTime();
                const v = typeof e.event === "string" ? parseFloat(e.event) : e.event;
                return { x: toX(t), y: toY(v) };
              })
              .filter((p) => !isNaN(p.x) && !isNaN(p.y));
            if (!pts.length) return null;
            const d = `M ${pts.map((p) => `${p.x},${p.y}`).join(" L ")}`;
            const isHigher = path.vote === "higher";
            const opacity = pathOpacity(path.similarity ?? 0) * 0.4;
            const color = isHigher ? `rgba(76,175,80,${opacity})` : `rgba(244,67,54,${opacity})`;
            return <path key={`hp-${pi}`} d={d} fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" />;
          })}

          {/* Forecast path lines */}
          {forecastPaths.map((path, pi) => {
            if (!path.events?.length) return null;
            const pts = path.events
              .map((e) => {
                const t = new Date(e.eventAt).getTime();
                const v = typeof e.event === "string" ? parseFloat(e.event) : e.event;
                return { x: toX(t), y: toY(v) };
              })
              .filter((p) => !isNaN(p.x) && !isNaN(p.y));
            if (!pts.length) return null;
            const d = `M ${pts.map((p) => `${p.x},${p.y}`).join(" L ")}`;
            const isHigher = path.vote === "higher";
            const opacity = pathOpacity(path.similarity ?? 0);
/*         
   const color = isHigher ? `rgba(76,175,80,${opacity})` : `rgba(244,67,54,${opacity})`;
            return (
              <path key={`fp-${pi}`} d={d} fill="none" stroke={color}
                strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                strokeDasharray="5,4" />
            );
*/

const color = isHigher ? `rgba(76,175,80,${opacity})` : `rgba(244,67,54,${opacity})`;

const { includePaths, ...rest } = buildPostBody(parsed.model, parsed.predictionInterval);


return (
  <path key={`fp-${pi}`} d={d} fill="none" stroke={color}
    strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
);


          })}

          {/* Interval start line */}
          {(() => {
            const x = toX(intervalStart);
            return (
              <g>
                <line x1={x} y1={0} x2={x} y2={chartHeight} stroke="#4CAF50" strokeWidth="1.5" strokeDasharray="4,3" opacity="0.8" />
                <text x={x + 3} y={10} fontSize="9" fill="#4CAF50">Start</text>
              </g>
            );
          })()}

          {/* Interval end line */}
          {(() => {
            const x = toX(intervalEnd);
            return (
              <g>
                <line x1={x} y1={0} x2={x} y2={chartHeight} stroke="#9C27B0" strokeWidth="1.5" strokeDasharray="4,3" opacity="0.8" />
                <text x={x - 24} y={10} fontSize="9" fill="#9C27B0">End</text>
              </g>
            );
          })()}

          {/* Now line (if within range) */}
          {now >= xMin && now <= xMax && (() => {
            const x = toX(now);
            return (
              <line x1={x} y1={0} x2={x} y2={chartHeight}
                stroke="#2196F3" strokeWidth="1.5" strokeDasharray="4,4" opacity="0.6" />
            );
          })()}

          {/* Current value dot */}
          {prediction.currentValue && prediction.currentEventAt && (() => {
            const t = new Date(prediction.currentEventAt).getTime();
            const x = toX(t);
            const y = toY(prediction.currentValue);
            return (
              <circle cx={x} cy={y} r="4" fill="#2196F3" stroke="#fff" strokeWidth="1.5" />
            );
          })()}

          {/* Start value dot */}
          {prediction.startValue && (() => {
            const x = toX(intervalStart);
            const y = toY(prediction.startValue);
            return (
              <circle cx={x} cy={y} r="4" fill="#FF9800" stroke="#fff" strokeWidth="1.5" />
            );
          })()}
        </svg>
      </div>

      {/* Legend */}
      <div style={{ display: "flex", gap: "16px", marginTop: "8px", fontSize: "11px", color: "#666", flexWrap: "wrap" }}>
<div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
  <svg width="20" height="10"><line x1="0" y1="5" x2="20" y2="5" stroke="#2196F3" strokeWidth="2" /></svg>
  <span>Live history</span>
</div>
        <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
          <svg width="20" height="10"><line x1="0" y1="5" x2="20" y2="5" stroke="rgba(76,175,80,0.6)" strokeWidth="2" /></svg>
          <span>Higher paths ({forecastPaths.filter(p => p.vote === "higher").length})</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
          <svg width="20" height="10"><line x1="0" y1="5" x2="20" y2="5" stroke="rgba(244,67,54,0.6)" strokeWidth="2" /></svg>
          <span>Lower paths ({forecastPaths.filter(p => p.vote === "lower").length})</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
          <svg width="20" height="10"><circle cx="10" cy="5" r="3" fill="#FF9800" /></svg>
          <span>Interval start</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
          <svg width="20" height="10"><circle cx="10" cy="5" r="3" fill="#2196F3" /></svg>
          <span>Current</span>
        </div>
      </div>

<div style={{ marginTop: "12px", borderTop: "1px solid #eee", paddingTop: "8px" }}>
  <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-start", gap: "8px" }}>

    {/* Request button */}
    <button
      onClick={() => setRevealerOpen((v) => !v)}
      style={{
        background: "none",
        border: "1px solid #ddd",
        borderRadius: "4px",
        padding: "4px 10px",
        fontSize: "11px",
        color: revealerOpen ? "#333" : "#888",
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        gap: "6px",
        flexShrink: 0,
      }}
    >
      <span>{revealerOpen ? "▾" : "▸"}</span>
      <span>{parsed.modelType === "distribution" ? "POST" : "GET"} request</span>
    </button>

    {/* Request content — full width, forces next item to new line */}
    {revealerOpen && (
      <pre style={{
        flexBasis: "100%",
        padding: "10px",
        backgroundColor: "#f5f5f5",
        borderRadius: "4px",
        fontSize: "11px",
        color: "#333",
        overflowX: "auto",
        whiteSpace: "pre-wrap",
        wordBreak: "break-all",
        margin: 0,
      }}>
{/*
        {parsed.modelType === "distribution"
          ? [
              `POST ${buildPostUrl(parsed.uuid, parsed.key)}`,
              `Content-Type: application/json`,
              `\n${JSON.stringify(buildPostBody(parsed.model, parsed.predictionInterval), null, 2)}`,
            ].join("\n")
          : `GET ${BASE_URL}/prediction/${parsed.uuid}-snapshot-${parsed.key}-model-${parsed.model}-${parsed.horizon}-includepaths.json`
        }
*/}
{parsed.modelType === "distribution"
  ? [
      `POST ${buildPostUrl(parsed.uuid, parsed.key)}`,
      `Content-Type: application/json`,
      apiKey ? `X-API-Key: ${apiKey}` : `X-API-Key: <your api key>`,
`\n${JSON.stringify(Object.fromEntries(Object.entries(buildPostBody(parsed.model, parsed.predictionInterval)).filter(([key]) => key !== 'includePaths')), null, 2)}`
    ].join("\n")
  : [
      `GET ${BASE_URL}/futurity/${parsed.uuid}-snapshot-${parsed.key}-model-${parsed.model}-${parsed.horizon}.json`,
      apiKey ? `X-API-Key: ${apiKey}` : `X-API-Key: <your api key>`,
    ].join("\n")
}


      </pre>
    )}

    {/* Response button */}
    <button
      onClick={() => setResponseRevealerOpen((v) => !v)}
      style={{
        background: "none",
        border: "1px solid #ddd",
        borderRadius: "4px",
        padding: "4px 10px",
        fontSize: "11px",
        color: responseRevealerOpen ? "#333" : "#888",
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        gap: "6px",
        flexShrink: 0,
      }}
    >
      <span>{responseRevealerOpen ? "▾" : "▸"}</span>
      <span>{parsed.modelType === "distribution" ? "POST" : "GET"} response</span>
    </button>

    {/* Response content — full width */}
    {responseRevealerOpen && (
      <pre style={{
        flexBasis: "100%",
        padding: "10px",
        backgroundColor: "#f0f4ff",
        borderRadius: "4px",
        fontSize: "11px",
        color: "#333",
        overflowX: "auto",
        whiteSpace: "pre-wrap",
        wordBreak: "break-all",
        margin: 0,
      }}>
        {predictionData ? JSON.stringify(predictionData, null, 2) : "No response data yet."}
      </pre>
    )}

  </div>
</div>

    </div>
  );
}
