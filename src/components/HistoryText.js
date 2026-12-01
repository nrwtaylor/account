import React, { useState, useEffect } from "react";
import { useLiveData } from "../util/LiveDataContext";
import LoadingIndicator from "./LoadingIndicator";

export default function HistoryText(props) {
  const {
    signalId,
    collection,
    itemKey,
    timestep = "5m",
    maxAgeDays = 14,
    numLines = 10,
    onClose,
  } = props;

  const { isFetchingAllowed } = useLiveData();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchHistory();
  }, [signalId, collection, itemKey, timestep, maxAgeDays, isFetchingAllowed]);

  const fetchHistory = async () => {
    setLoading(true);
    setError(null);
    try {
      const collectionPart = collection === "Sensors" ? "" : `${collection}-`;
      const url = `https://stackr.ca/history/${signalId}-snapshot-${collectionPart}${itemKey.toLowerCase()}-${timestep}-maxage-${maxAgeDays}d.json`;
      const response = await fetch(url);
      if (!response.ok) { setError("Failed to fetch history data"); setLoading(false); return; }
      const json = await response.json();
      if (json.thingReport?.history) {
        setData(json.thingReport.history);
      } else {
        setError("Invalid data format");
      }
    } catch (err) {
      setError(err.message || "Failed to load history");
    }
    setLoading(false);
  };

  const containerStyle = { backgroundColor: "#fff", border: "1px solid #e0e0e0", borderRadius: "8px", padding: "16px", marginTop: "12px" };
  const headerStyle = { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" };
  const titleStyle = { fontSize: "14px", fontWeight: "600", color: "#333", textTransform: "uppercase", letterSpacing: "0.5px" };

  const CloseButton = () => (
    <button onClick={onClose} style={{ background: "none", border: "none", fontSize: "24px", cursor: "pointer", color: "#999", padding: "0 8px" }}>×</button>
  );

  if (loading) return <div style={containerStyle}><LoadingIndicator minHeight="200px" /></div>;
  if (error) return <div style={containerStyle}><div style={headerStyle}><div style={titleStyle}>{itemKey}</div>{onClose && <CloseButton />}</div><div style={{ color: "#d32f2f", padding: "20px", textAlign: "center" }}>{error}</div></div>;
  if (!data || data.length === 0) return <div style={containerStyle}><div style={headerStyle}><div style={titleStyle}>{itemKey}</div>{onClose && <CloseButton />}</div><div style={{ color: "#999", padding: "20px", textAlign: "center" }}>No data available</div></div>;
/*
  const rows = [...data]
    .sort((a, b) => new Date(b.eventAt) - new Date(a.eventAt))
    .slice(0, numLines);
*/

const rows = [...data]
  .sort((a, b) => new Date(a.eventAt) - new Date(b.eventAt))
  .filter((row, i, arr) => i === 0 || String(row.event) !== String(arr[i - 1].event))
  .reverse()
  .slice(0, numLines);

return (
  <div style={containerStyle}>
    <div style={headerStyle}>
      <div style={titleStyle}>{itemKey} — Last {numLines} Events</div>
      {onClose && <CloseButton />}
    </div>
    <div style={{ fontFamily: "monospace", fontSize: "13px", display: "grid", gridTemplateColumns: "max-content 1fr" }}>
      {rows.map((row, i) => (
        <React.Fragment key={i}>
          <span style={{
            whiteSpace: "nowrap",
            padding: "6px 16px 6px 0",
            borderBottom: "1px solid #f0f0f0",
            color: i === 0 ? "#666" : "#999"
          }}>
            {new Date(row.eventAt).toLocaleString()}
          </span>
          <span style={{
            padding: "6px 0",
            borderBottom: "1px solid #f0f0f0",
            color: i === 0 ? "#333" : "#666"
          }}>
            {String(row.event)}
          </span>
        </React.Fragment>
      ))}
    </div>
  </div>
);


  return (
    <div style={containerStyle}>
      <div style={headerStyle}>
        <div style={titleStyle}>{itemKey} — Last {numLines} Events</div>
        {onClose && <CloseButton />}
      </div>
      <div style={{ fontFamily: "monospace", fontSize: "13px" }}>
        {rows.map((row, i) => (

<div style={{ fontFamily: "monospace", fontSize: "13px", display: "grid", gridTemplateColumns: "max-content 1fr" }}>
  {rows.map((row, i) => (
    <React.Fragment key={i}>
      <span style={{ 
        color: "#999", 
        whiteSpace: "nowrap", 
        padding: "6px 16px 6px 0", 
        borderBottom: "1px solid #f0f0f0",
        color: i === 0 ? "#666" : "#999"
      }}>
        {new Date(row.eventAt).toLocaleString()}
      </span>
      <span style={{ 
        padding: "6px 0", 
        borderBottom: "1px solid #f0f0f0",
        color: i === 0 ? "#333" : "#666"
      }}>
        {String(row.event)}
      </span>
    </React.Fragment>
  ))}
</div>

        ))}
      </div>
    </div>
  );
}

/*

          <div key={i} style={{ display: "flex", gap: "16px", padding: "6px 0", borderBottom: "1px solid #f0f0f0", color: i === 0 ? "#333" : "#666" }}>
            <span style={{ color: "#999", whiteSpace: "nowrap" }}>{new Date(row.eventAt).toLocaleString()}</span>
            <span>{String(row.event)}</span>
          </div>


*/
