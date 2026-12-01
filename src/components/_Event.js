// Event.js
import React, { useState, useEffect } from "react";

import { useSubscriber } from "./../util/SubscriberContext";
import { useThing } from "./../util/ThingContext";

import LoadingIndicator from "./LoadingIndicator";
import HistoryChart from "./HistoryChart";
import PredictionChart from "./PredictionChart";
import InstructionCard from "./InstructionCard";

import { formatTemporalOffset } from "stack-js/src/util/time";
import { Container, Typography, Box, Divider } from "@mui/material";

export default function Event({ type, uuid }) {

  const { token: subscriberToken } = useSubscriber();
  const { getThingByUuid } = useThing();

  const [message, setMessage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!uuid || !subscriberToken) return;

    setLoading(true);
    setError(null);

    getThingByUuid(uuid, subscriberToken)
      .then((result) => {
        setMessage(result);
      })
      .catch((e) => {
        console.error("Event: Failed to fetch thing by uuid", e);
        setError(e.message);
      })
      .finally(() => setLoading(false));
  }, [uuid, subscriberToken]);


  const condition = message?.thingData?.variables?.condition;
  const isAlert = !!condition;
  const isResolved = condition?.reason === "condition_resolved";

  const forecast = message?.thingData?.variables?.forecast;
  const isForecast = message?.isForecast;
  const prediction = message?.variables?.prediction;
  const isPrediction = !!prediction;

  const instructionVars =
    message?.variables?.instruction ??
    message?.thingData?.variables?.instruction;
  const isInstruction = !!instructionVars;

  const url = message?.url ?? "";

  // Parse subject to extract chart parameters (same logic as MessageBug)
  let chartSignalId = null;
  let chartCollection = null;
  let chartItemKey = null;
  let forecastThreshold = null;
  let forecastPath = null;
  let forecastBreachPoint = null;

  if (isForecast && message?.subject) {
    const uuidMatch = message.subject.match(
      /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})-(.+)$/i
    );
    if (uuidMatch) {
      chartSignalId = uuidMatch[1];
      const remainder = uuidMatch[2];
      const parts = remainder.split("-");
      if (parts.length >= 3) {
        chartCollection = parts[0];
        chartItemKey = parts[1];
        if (forecast) {
          forecastThreshold = forecast.threshold;
          forecastPath = forecast.projectedPath;
          forecastBreachPoint = forecast.breachPoint;
        }
      }
    }
  }

  function formatPartialTimestamp(partialIso) {
    if (!partialIso) return "";
    const isUTC =
      partialIso.includes("Z") || /[+-]\d{2}:\d{2}$/.test(partialIso);
    const [datePart, timePart] = partialIso.split("T");
    const [year, month, day] = datePart.split("-");
    const [hour, minute] = (timePart || "")
      .replace(/Z.*$/, "")
      .replace(/[+-]\d{2}:\d{2}$/, "")
      .split(":");

    const hasYear = year && !year.includes("X");
    const hasMonth = month && !month.includes("X");
    const hasDay = day && !day.includes("X");
    const hasHour = hour && !hour.includes("X");
    const hasMinute = minute && !minute.includes("X");

    const now = new Date();
    const useYear = hasYear ? parseInt(year) : isUTC ? now.getUTCFullYear() : now.getFullYear();
    const useMonth = hasMonth ? parseInt(month) - 1 : isUTC ? now.getUTCMonth() : now.getMonth();
    const useDay = hasDay ? parseInt(day) : isUTC ? now.getUTCDate() : now.getDate();
    const useHour = hasHour ? parseInt(hour) : 0;
    const useMinute = hasMinute ? parseInt(minute) : 0;

    const date = isUTC
      ? new Date(Date.UTC(useYear, useMonth, useDay, useHour, useMinute))
      : new Date(useYear, useMonth, useDay, useHour, useMinute);

    if (hasYear && hasMonth && hasDay && hasHour && hasMinute) return date.toLocaleString();
    if (hasYear && hasMonth && hasDay) return date.toLocaleDateString();
    if (!hasYear && hasMonth && hasDay && hasHour)
      return date.toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
    if (!hasYear && hasMonth && hasDay)
      return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
    if (hasYear && !hasMonth && !hasDay)
      return date.toLocaleDateString(undefined, { year: "numeric" });
    return partialIso;
  }

  const [linkPreview, setLinkPreview] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState(false);

  useEffect(() => {
    if (!url || !url.startsWith("http")) return;
    setPreviewLoading(true);
    setPreviewError(false);

    fetch(`https://stackr.ca/api/greywolf/link-preview?url=${encodeURIComponent(url)}`)
      .then((res) => {
        if (!res.ok) throw new Error("Preview failed");
        return res.json();
      })
      .then((data) => setLinkPreview(data?.data))
      .catch(() => setPreviewError(true))
      .finally(() => setPreviewLoading(false));
  }, [url]);



  if (loading) {
    return (
      <Container maxWidth="md">
        <Box py={4}>
          <LoadingIndicator />
        </Box>
      </Container>
    );
  }

  if (error) {
    return (
      <Container maxWidth="md">
        <Box py={4}>
          <Typography color="error">Failed to load event: {error}</Typography>
        </Box>
      </Container>
    );
  }

  if (!message) {
    return (
      <Container maxWidth="md">
        <Box py={4}>
          <Typography color="textSecondary">Event not found.</Typography>
        </Box>
      </Container>
    );
  }
  const infoStyle = { fontSize: "13px", color: "#666", marginBottom: "8px" };
  const sectionStyle = { marginTop: "16px", paddingTop: "12px", borderTop: "1px solid #e0e0e0" };
  const sectionTitleStyle = { fontSize: "12px", fontWeight: "600", color: "#999", marginBottom: "8px", textTransform: "uppercase" };
  const previewStyle = { marginTop: "12px", marginBottom: "12px", border: "1px solid #e0e0e0", borderRadius: "6px", overflow: "hidden", backgroundColor: "#fff", cursor: "pointer" };
  const previewImageStyle = { width: "100%", height: "150px", objectFit: "cover", display: "block", backgroundColor: "#f5f5f5" };
  const previewContentStyle = { padding: "12px" };
  const previewTitleStyle = { fontSize: "14px", fontWeight: "600", color: "#333", marginBottom: "6px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" };
  const previewDescStyle = { fontSize: "12px", color: "#666", lineHeight: "1.4", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" };
  const previewSiteStyle = { fontSize: "11px", color: "#999", marginTop: "6px" };
  const linkStyle = { display: "inline-block", padding: "8px 16px", backgroundColor: "#1976d2", color: "white", borderRadius: "4px", textDecoration: "none", fontSize: "14px", fontWeight: "500", marginBottom: "12px" };


  return (
    <Container maxWidth="md">
      <Box py={3}>
        <Typography variant="h5" gutterBottom>
          {isAlert ? "Alert" : type.charAt(0).toUpperCase() + type.slice(1)} Details
        </Typography>
        <Divider sx={{ mb: 2 }} />

        {/* Link Preview */}
        {url && !url.startsWith("https://stackr.ca") && (
          <>
            {previewLoading && <LoadingIndicator minHeight="60px" />}
            {linkPreview && !previewError && (
              <a href={url} target="_blank" rel="noopener noreferrer" style={{ textDecoration: "none", display: "block" }}>
                <div style={{ fontSize: "11px", color: "#1976d2", marginBottom: "6px", fontWeight: "500", display: "flex", alignItems: "center", gap: "4px" }}>
                  <span>🔗</span>
                  <span>{new URL(url).hostname}</span>
                </div>
                <div style={previewStyle}>
                  {linkPreview.image && (
                    <img src={linkPreview.image} alt="Preview" style={previewImageStyle} onError={(e) => { e.target.style.display = "none"; }} />
                  )}
                  <div style={previewContentStyle}>
                    {linkPreview.title && <div style={previewTitleStyle}>{linkPreview.title} <span style={{ marginLeft: "8px", fontSize: "14px", opacity: 0.5 }}>↗</span></div>}
                    {linkPreview.description && <div style={previewDescStyle}>{linkPreview.description}</div>}
                    {linkPreview.siteName && <div style={previewSiteStyle}>{linkPreview.siteName}</div>}
                  </div>
                </div>
              </a>
            )}
            {previewError && <a href={url} target="_blank" rel="noopener noreferrer" style={linkStyle}>Open Link →</a>}
          </>
        )}

        {/* Alert vs Event info */}
        {isAlert ? (
          <>
            <div style={infoStyle}><strong>Status:</strong> {isResolved ? "Resolved" : "Triggered"}</div>
            <div style={infoStyle}><strong>Condition Type:</strong> {condition.conditionType}</div>
            {condition.alert?.value !== undefined && <div style={infoStyle}><strong>Current Value:</strong> {condition.alert.value}</div>}
            {condition.alert?.threshold !== undefined && <div style={infoStyle}><strong>Threshold:</strong> {condition.alert.threshold}</div>}
            {condition.alert?.daysUntil !== undefined && <div style={infoStyle}><strong>Days Until:</strong> {condition.alert.daysUntil}</div>}
            <div style={infoStyle}><strong>When:</strong> {formatTemporalOffset(message?.at)}</div>
            <div style={infoStyle}><strong>Alert Time:</strong> {new Date(message?.at).toLocaleString()}</div>
          </>
        ) : (
          <>
            <div style={infoStyle}><strong>When:</strong> {formatTemporalOffset(message?.at)}</div>
            <div style={infoStyle}><strong>Event Time:</strong> {formatPartialTimestamp(message?.eventAt)}</div>
          </>
        )}

        {/* Meta */}
        <div style={sectionStyle}>
          <div style={sectionTitleStyle}>Message Info</div>
          {uuid && (
            <div style={{ ...infoStyle, fontFamily: "monospace", fontSize: "11px" }}>
              <strong>UUID:</strong> {uuid}
            </div>
          )}
          <div style={{ ...infoStyle, fontFamily: "monospace", fontSize: "11px" }}>
            <strong>Type:</strong> {type}
          </div>
        </div>

        {/* Forecast Chart */}
        {isForecast && chartSignalId && chartCollection && chartItemKey && (
          <div style={sectionStyle}>
            <div style={sectionTitleStyle}>Forecast Visualization</div>
            <HistoryChart
              signalId={chartSignalId}
              collection={chartCollection === "sensors" ? "Sensors" : chartCollection}
              itemKey={chartItemKey}
              timestep="5m"
              maxAgeDays={7}
              unit=""
              forecastThreshold={forecastThreshold}
              forecastBreachPath={forecastPath}
              forecastBreachPoint={forecastBreachPoint}
              showForecastPaths={false}
            />
          </div>
        )}

        {/* Prediction */}
        {isPrediction && (
          <div style={sectionStyle}>
            <div style={sectionTitleStyle}>Prediction</div>
            <PredictionChart
              signalId={chartSignalId}
              collection={chartCollection === "sensors" ? "Sensors" : chartCollection}
              itemKey={chartItemKey}
              message={message}
            />
          </div>
        )}

        {/* Instruction */}
        {isInstruction && (
          <div style={sectionStyle}>
            <div style={sectionTitleStyle}>Instruction</div>
            <InstructionCard message={message} onClose={() => {}} />
          </div>
        )}
      </Box>
    </Container>
  );
}
