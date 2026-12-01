// MessageBug.js
import React, { useState, useEffect } from "react";

import { useRouter } from "next/router";

import { useSubscriber } from "./../util/SubscriberContext";
import {
  useThing,
  useThingWatcherBySubjectToken,
} from "./../util/ThingContext";

import LoadingIndicator from "./LoadingIndicator";
import HistoryChart from "./HistoryChart";
import PredictionChart from "./PredictionChart";
import InstructionCard from "./InstructionCard";

import { extractUuid } from "stack-js/src/util/text";
import { extractUrl } from "stack-js/src/util/text";
import { humanIsoAge, formatTemporalOffset } from "stack-js/src/util/time";

export default function MessageBug(props) {
  const {
    message,
    url,
    onClose,
    uuid,
    collection = "event",
    itemKey = "",
  } = props;

  const { token: subscriberToken } = useSubscriber();


const { seedCache } = useThing();
const router = useRouter();

  const condition = message?.thingData?.variables?.condition;
  const isAlert = !!condition;
  const isResolved = condition?.reason === "condition_resolved";

  // Parse forecast info
  const forecast = message?.thingData?.variables?.forecast;
  const isForecast = message?.isForecast;

  const prediction = message?.variables?.prediction;
  const isPrediction = !!prediction;

const instructionVars = message?.variables?.instruction ?? message?.thingData?.variables?.instruction;
const isInstruction = !!instructionVars;

  // Parse subject to extract chart parameters
  let chartSignalId = null;
  let chartCollection = null;
  let chartItemKey = null;
  let forecastThreshold = null;
  let forecastPath = null;
  let forecastBreachPoint = null;

  if (isForecast && message?.subject) {
    // Subject format: "UUID-collection-itemKey-CONDITIONTYPE-FORECAST"
    // UUID has dashes, so we need to extract it carefully
    // Example: "e30fe526-fa62-4584-b33b-f5997296fb57-sensors-windspeed-HIGH-FORECAST"

    // Match UUID pattern (8-4-4-4-12 hex digits)
    const uuidMatch = message.subject.match(
      /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})-(.+)$/i
    );

    if (uuidMatch) {
      chartSignalId = uuidMatch[1]; // The UUID
      const remainder = uuidMatch[2]; // Everything after UUID

      // Now split the remainder
      const parts = remainder.split("-");

      if (parts.length >= 3) {
        chartCollection = parts[0]; // "sensors"
        chartItemKey = parts[1]; // "windspeed"
        // parts[2] would be "HIGH", parts[3] would be "FORECAST"

        // Extract forecast data
        if (forecast) {
          forecastThreshold = forecast.threshold;
          forecastPath = forecast.projectedPath;
          forecastBreachPoint = forecast.breachPoint;
        }
      }
    }
  }

  let signalId = uuid ? `${uuid}-${collection.toLowerCase()}` : null;
  if (itemKey !== "" && itemKey !== null) {
    signalId = signalId + "-" + itemKey.toLowerCase();
  }

  function formatPartialTimestamp(partialIso) {
    if (!partialIso) return "";

    // Check if this is a UTC timestamp (ends with Z or has timezone offset)
    const isUTC =
      partialIso.includes("Z") || /[+-]\d{2}:\d{2}$/.test(partialIso);

    // Split into date and time parts
    const [datePart, timePart] = partialIso.split("T");
    const [year, month, day] = datePart.split("-");
    const [hour, minute, second] = (timePart || "")
      .replace(/Z.*$/, "")
      .replace(/[+-]\d{2}:\d{2}$/, "")
      .split(":");

    // Check what's available (not containing X)
    const hasYear = year && !year.includes("X");
    const hasMonth = month && !month.includes("X");
    const hasDay = day && !day.includes("X");
    const hasHour = hour && !hour.includes("X");
    const hasMinute = minute && !minute.includes("X");

    // Build date
    const now = new Date();
    const useYear = hasYear
      ? parseInt(year)
      : isUTC
      ? now.getUTCFullYear()
      : now.getFullYear();
    const useMonth = hasMonth
      ? parseInt(month) - 1
      : isUTC
      ? now.getUTCMonth()
      : now.getMonth();
    const useDay = hasDay
      ? parseInt(day)
      : isUTC
      ? now.getUTCDate()
      : now.getDate();
    const useHour = hasHour ? parseInt(hour) : 0;
    const useMinute = hasMinute ? parseInt(minute) : 0;

    // Use appropriate Date constructor based on whether input is UTC
    const date = isUTC
      ? new Date(Date.UTC(useYear, useMonth, useDay, useHour, useMinute))
      : new Date(useYear, useMonth, useDay, useHour, useMinute);

    // Format based on available components
    if (hasYear && hasMonth && hasDay && hasHour && hasMinute) {
      return date.toLocaleString();
    } else if (hasYear && hasMonth && hasDay) {
      return date.toLocaleDateString();
    } else if (!hasYear && hasMonth && hasDay && hasHour) {
      return date.toLocaleString(undefined, {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      });
    } else if (!hasYear && hasMonth && hasDay) {
      return date.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
      });
    } else if (hasYear && !hasMonth && !hasDay) {
      return date.toLocaleDateString(undefined, { year: "numeric" });
    }

    return partialIso;
  }

  const subscriberThing = useThingWatcherBySubjectToken(
    signalId,
    subscriberToken
  );

  const [linkPreview, setLinkPreview] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState(false);

const handleShare = () => {
  navigator.clipboard.writeText(`${window.location.origin}/event/${uuid}`);
};	

const handleViewFull = () => {
  if (message?.thingData) {
    seedCache([message.thingData]);
  }
  router.push(`/event-${uuid}`);
};

  // Fetch link preview from backend
  useEffect(() => {
    if (!url || !url.startsWith("http")) return;

    setPreviewLoading(true);
    setPreviewError(false);

    fetch(
      `https://stackr.ca/api/greywolf/link-preview?url=${encodeURIComponent(
        url
      )}`
    )
      .then((res) => {
        if (!res.ok) throw new Error("Preview failed");
        return res.json();
      })
      .then((data) => {
        setLinkPreview(data?.data);
      })
      .catch((err) => {
        console.log("Preview fetch failed:", err);
        setPreviewError(true);
      })
      .finally(() => {
        setPreviewLoading(false);
      });
  }, [url]);

  const containerStyle = {
    backgroundColor: "#f0f7ff",
    border: "1px solid #cce0ff",
    borderRadius: "8px",
    padding: window.innerWidth <= 768 ? "8px" : "16px",
    marginTop: "8px",
    marginBottom: "8px",
    animation: "slideDown 0.3s ease-out",
  };

  const headerStyle = {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "12px",
    paddingBottom: "8px",
    borderBottom: "1px solid #e0e0e0",
  };

  const linkStyle = {
    display: "inline-block",
    padding: "8px 16px",
    backgroundColor: "#1976d2",
    color: "white",
    borderRadius: "4px",
    textDecoration: "none",
    fontSize: "14px",
    fontWeight: "500",
    marginBottom: "12px",
  };

  const infoStyle = {
    fontSize: "13px",
    color: "#666",
    marginBottom: "8px",
  };

  const sectionStyle = {
    marginTop: "16px",
    paddingTop: "12px",
    borderTop: "1px solid #e0e0e0",
  };

  const sectionTitleStyle = {
    fontSize: "12px",
    fontWeight: "600",
    color: "#999",
    marginBottom: "8px",
    textTransform: "uppercase",
  };

  const previewStyle = {
    marginTop: "12px",
    marginBottom: "12px",
    border: "1px solid #e0e0e0",
    borderRadius: "6px",
    overflow: "hidden",
    backgroundColor: "#fff",
    cursor: "pointer",
    transition: "box-shadow 0.2s",
  };

  const previewImageStyle = {
    width: "100%",
    height: "150px",
    objectFit: "cover",
    display: "block",
    backgroundColor: "#f5f5f5",
  };

  const previewContentStyle = {
    padding: "12px",
  };

  const previewTitleStyle = {
    fontSize: "14px",
    fontWeight: "600",
    color: "#333",
    marginBottom: "6px",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  };

  const previewDescStyle = {
    fontSize: "12px",
    color: "#666",
    lineHeight: "1.4",
    display: "-webkit-box",
    WebkitLineClamp: 2,
    WebkitBoxOrient: "vertical",
    overflow: "hidden",
  };

  const previewSiteStyle = {
    fontSize: "11px",
    color: "#999",
    marginTop: "6px",
  };

  const lastRead = subscriberThing?.variables?.lastRead;
  const viewCount = subscriberThing?.variables?.viewCount;
  const firstRead = subscriberThing?.variables?.firstRead;
  const canonical = subscriberThing?.variables?.canonical;
  const flag = subscriberThing?.variables?.flag;

  return (
    <>
      {/*<pre>{JSON.stringify(message, null, 2)}</pre>*/}
      <style>
        {`
          @keyframes slideDown {
            from {
              opacity: 0;
              transform: translateY(-10px);
              max-height: 0;
            }
            to {
              opacity: 1;
              transform: translateY(0);
              max-height: 1500px;
            }
          }
          
          .preview-card:hover {
            box-shadow: 0 2px 8px rgba(0,0,0,0.1);
          }

.icon-btn:hover {
  color: #333 !important;
  transform: scale(1.2);
  transition: all 0.15s ease;
}

        `}
      </style>

      <div style={containerStyle}>
        {/*
        <div style={headerStyle}>
          <div style={{ fontSize: "14px", fontWeight: "600", color: "#333" }}>
            Event Details
          </div>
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
        </div>
*/}


        <div style={headerStyle}>
          <div style={{ fontSize: "14px", fontWeight: "600", color: "#333" }}>
            {isAlert ? "Alert Details" : "Event Details"}
          </div>
  <div style={{ display: "flex", alignItems: "center" }}>

    <button onClick={handleShare} className="icon-btn" style={{ background: "none", border: "none", fontSize: "16px", cursor: "pointer", color: "#999", padding: "0 8px" }}>
      🔗
    </button>

          <button
            onClick={onClose}
className="icon-btn" 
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


<button onClick={handleViewFull} className="icon-btn" style={{
  background: "none",
  border: "none",
  fontSize: "18px",
  cursor: "pointer",
  color: "#999",
  padding: "0 8px",
}}>
  ↗
</button>
</div>    

        </div>

        {/* Link Preview Card */}
        {url && !url.startsWith("https://stackr.ca") && (
          <>
            {previewLoading && (
              <div
                style={{
                  padding: "12px",
                  color: "#999",
                  fontSize: "13px",
                  textAlign: "center",
                }}
              >
                <LoadingIndicator minHeight="60px" />
                {/*                Loading preview...*/}
              </div>
            )}

            {linkPreview && !previewError && (
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                style={{ textDecoration: "none", display: "block" }}
              >
                {/* Domain indicator */}
                <div
                  style={{
                    fontSize: "11px",
                    color: "#1976d2",
                    marginBottom: "6px",
                    fontWeight: "500",
                    display: "flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <span>🔗</span>
                  <span>{new URL(url).hostname}</span>
                </div>

                <div style={previewStyle} className="preview-card">
                  {linkPreview.image && (
                    <img
                      src={linkPreview.image}
                      alt="Preview"
                      style={previewImageStyle}
                      onError={(e) => {
                        e.target.style.display = "none";
                      }}
                    />
                  )}
                  <div style={previewContentStyle}>
                    {linkPreview.title && (
                      <div style={previewTitleStyle}>
                        {linkPreview.title}
                        <span
                          style={{
                            marginLeft: "8px",
                            fontSize: "14px",
                            opacity: 0.5,
                            transition: "opacity 0.2s",
                          }}
                        >
                          ↗
                        </span>
                      </div>
                    )}
                    {linkPreview.description && (
                      <div style={previewDescStyle}>
                        {linkPreview.description}
                      </div>
                    )}
                    {linkPreview.siteName && (
                      <div style={previewSiteStyle}>{linkPreview.siteName}</div>
                    )}
                  </div>
                </div>
              </a>
            )}

            {/*            
<pre>{JSON.stringify(linkPreview, null, 2)}</pre>
<pre>{JSON.stringify(previewError, null, 2)}</pre>
*/}

            {previewError && (
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                style={linkStyle}
              >
                Open Link →
              </a>
            )}
          </>
        )}
        {/*        
{uuid}
{JSON.stringify(message, null, 2)}
*/}

        {isAlert ? (
          <>
            <div style={infoStyle}>
              <strong>Status:</strong> {isResolved ? "Resolved" : "Triggered"}
            </div>

            <div style={infoStyle}>
              <strong>Condition Type:</strong> {condition.conditionType}
            </div>

            {condition.alert?.value !== undefined && (
              <div style={infoStyle}>
                <strong>Current Value:</strong> {condition.alert.value}
              </div>
            )}

            {condition.alert?.threshold !== undefined && (
              <div style={infoStyle}>
                <strong>Threshold:</strong> {condition.alert.threshold}
              </div>
            )}

            {condition.alert?.daysUntil !== undefined && (
              <div style={infoStyle}>
                <strong>Days Until:</strong> {condition.alert.daysUntil}
              </div>
            )}

            <div style={infoStyle}>
              <strong>When:</strong> {formatTemporalOffset(message?.at)}
            </div>
            <div style={infoStyle}>
              <strong>Alert Time:</strong>{" "}
              {new Date(message?.at).toLocaleString()}
            </div>
          </>
        ) : (
          <>
            <div style={infoStyle}>
              <strong>When:</strong> {formatTemporalOffset(message?.at || message?.eventAt)}
            </div>

            <div style={infoStyle}>
              <strong>Event Time:</strong>{" "}
              {formatPartialTimestamp(message?.at || message?.eventAt)}
            </div>
          </>
        )}

        {/*
        <div style={infoStyle}>
          <strong>When:</strong> {formatTemporalOffset(message?.at)}
        </div>

        <div style={infoStyle}>
          <strong>Event Time:</strong> {new Date(message?.eventAt).toLocaleString()}
        </div>
*/}
        {/*
        <div style={infoStyle}>
          <strong>First Read At:</strong> {formatTemporalOffset(message?.firstReadAt)}
        </div>

        <div style={infoStyle}>
          <strong>Last Read At:</strong> {formatTemporalOffset(message?.lastReadAt)}
        </div>
*/}
        {/*
        {message?.createdAt && (
          <div style={infoStyle}>
            <strong>Created:</strong> {message?.createdAt}
          </div>
        )}
   */}
        {/* Tracking Information Section */}
        {false && subscriberThing && subscriberThing?.thing && (
          <div style={sectionStyle}>
            <div style={sectionTitleStyle}>Your Tracking</div>
            {JSON.stringify(subscriberThing, null, 2)}
            {lastRead && (
              <div style={infoStyle}>
                <strong>Last Read:</strong> {formatTemporalOffset(lastRead)} ago
              </div>
            )}

            {firstRead && (
              <div style={infoStyle}>
                <strong>First Read:</strong> {formatTemporalOffset(firstRead)}{" "}
                ago
              </div>
            )}

            {viewCount !== undefined && (
              <div style={infoStyle}>
                <strong>View Count:</strong> {viewCount}
              </div>
            )}

            {canonical !== undefined && (
              <div style={infoStyle}>
                <strong>Status:</strong> {canonical ? "Canonical" : "Duplicate"}
              </div>
            )}

            {flag && (
              <div style={infoStyle}>
                <strong>Flag:</strong>{" "}
                <span style={{ color: flag }}>{flag}</span>
              </div>
            )}
          </div>
        )}

        {/* Message Details Section */}
        <div style={sectionStyle}>
          <div style={sectionTitleStyle}>Message Info</div>

          {message?.subject &&
            !isAlert && url &&
            !url.startsWith("https://stackr.ca") && (
              <div style={{ ...infoStyle, wordBreak: "break-word" }}>
                <strong>URL:</strong> {url}
              </div>
            )}

          {message?.subject && !isAlert && (
            <div style={infoStyle}>
              <strong>First Read At:</strong>{" "}
              {formatTemporalOffset(message?.firstReadAt)}
            </div>
          )}

          {message?.subject && !isAlert && (
            <div style={infoStyle}>
              <strong>Last Read At:</strong>{" "}
              {formatTemporalOffset(message?.lastReadAt)}
            </div>
          )}
          {uuid && (
            <div
              style={{
                ...infoStyle,
                fontFamily: "monospace",
                fontSize: "11px",
              }}
            >
              <strong>UUID:</strong> {uuid}
            </div>
          )}
        </div>

        {/*
signalId {signalId}
chartSignalId {chartSignalId}
*/}
        {/* Forecast Chart Section */}
        {isForecast && chartSignalId && chartCollection && chartItemKey && (
          <div style={sectionStyle}>
            <div style={sectionTitleStyle}>Forecast Visualization</div>
            <HistoryChart
              signalId={chartSignalId}
              collection={
                chartCollection === "sensors" ? "Sensors" : chartCollection
              }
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

        {isPrediction && (
          <div style={sectionStyle}>
            <div style={sectionTitleStyle}>Prediction</div>
            {/*
MessageBug
{JSON.stringify(message?.variables?.prediction, null, 2)}
*/}
            <PredictionChart
              signalId={chartSignalId}
              collection={
                chartCollection === "sensors" ? "Sensors" : chartCollection
              }
              itemKey={chartItemKey}
              message={message}
            />
          </div>
        )}

{isInstruction && (
  <div style={sectionStyle}>
    <div style={sectionTitleStyle}>Instruction</div>
    <InstructionCard
      message={message}
      onClose={onClose}
    />
  </div>
)}


      </div>
    </>
  );
}
