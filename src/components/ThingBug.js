import React, { useState, useEffect } from "react";
//import { useThing } from "./../util/ThingContext";
import { useSubscriber } from "./../util/SubscriberContext";
import AlertManager from "./AlertManager";
import ThingDebug from "./ThingDebug";

import {
  useThing,
  useThingWatcherByUuid,
  useThingWatcherBySubjectToken,
} from "./../util/ThingContext";
import { extractUuid } from "stack-js/src/util/text";

/*

s:uuid={extractUuid(signalId)}
TimeBug.js:import { extractUuid } from "stack-js/src/util/text";


*/

/**
 * ThingBug - Component for managing thing alerts
 * Shows AlertManager by default, with optional technical debug view
 *
 * @param {string} uuid - The UUID of the thing
 * @param {string} collection - The collection name (e.g., "snapshot", "event")
 * @param {string} itemKey - The item key (optional)
 * @param {function} onClose - Handler for closing the bug
 * @param {string} alertType - Type of alerts ('numeric', 'text', 'event')
 */
export default function ThingBug(props) {
  const {
    alertType = "numeric",
    uuid,
    collection,
    itemKey = "",
    onClose,
message
  } = props;

  // Get thing management functions from context
  const {
    getThingBySubjectWithCreate,
    updateSubscriberVariables,
    forgetThing,
  } = useThing();




// Need to think about what message thingData is.
// I think it is the subscription thing.

const condition = message?.thingData?.variables?.condition;
const isAlert = !!condition;
const isResolved = condition?.reason === "condition_resolved";



  const subscriptionThing = useThingWatcherByUuid(uuid);

  // Get subscriber token from context
  const { token: subscriberToken } = useSubscriber();

  //  const [subscriberThing, setSubscriberThing] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showDebug, setShowDebug] = useState(false);


var signalId = uuid + "-" + collection.toLowerCase();
if ((itemKey !== "") && (itemKey !== null)) {
  signalId = signalId + "-" + itemKey.toLowerCase();
}

  const subscriberThing = useThingWatcherBySubjectToken(
    signalId,
    subscriberToken
  );

  // Fetch both things using the UUID-based approach
  useEffect(() => {
    return;
    if (!subscriberToken || !signalId || !uuid) {
      return;
    }

    const fetchThing = async () => {
      setLoading(true);
      setError(null);

      try {
        console.log("ThingBug request signalId:", signalId);

        const result = await getThingBySubjectWithCreate(
          signalId,
          subscriberToken
        );

        console.log("ThingBug result:", result);
        // setSubscriberThing(result);  // result is the thing directly
      } catch (e) {
        console.error("ThingBug: Error fetching things:", e);
        setError("Failed to load thing data");
      } finally {
        setLoading(false);
      }
    };

    fetchThing();
  }, [
    uuid,
    signalId,
    subscriberToken,
    //    getThingBySubjectWithCreate,
  ]);

  // ... rest stays the same, already using subscriberToken correctly
  function handleForget(r) {
    forgetThing({ uuid: uuid }, subscriberToken)
      .then((r) => {
        alert("Forgot");
      })
      .catch((e) => {
        alert("error");
      });
  }

  // Handler for updating subscriber thing variables
  const handleUpdateSubscriberVariables = async (variableUpdates) => {
    console.log(
      "ThingBug: handleUpdateSubscriberVariables called with",
      variableUpdates
    );
    console.log("ThingBug: subscriberThing", subscriberThing);
    console.log("ThingBug: subscriberToken", subscriberToken);

    // Extract the actual thing data if subscriberThing is an Axios response
    const actualThing = subscriberThing;
    console.log("ThingBug: Extracted actualThing", actualThing);

    if (!actualThing?.subject || !subscriberToken) {
      console.warn("ThingBug: No subscriber thing or token available yet");
      console.warn("ThingBug: actualThing.subject", actualThing?.subject);
      console.warn("ThingBug: subscriberToken present", !!subscriberToken);
      return;
    }

    try {
      console.log(
        "ThingBug: Updating subscriber variables",
        actualThing.subject,
        variableUpdates
      );

      const updatedThing = await updateSubscriberVariables(
        actualThing.subject,
        variableUpdates,
        subscriberToken
      );

      // Set the updated thing (which should now be properly extracted)
      setSubscriberThing(updatedThing);
      console.log("ThingBug: Updated subscriber thing", updatedThing);
    } catch (e) {
      console.error("ThingBug: Error updating subscriber thing variables:", e);
      setError("Failed to update thing data");
    }
  };

  // Example: Toggle canonical status
  const handleToggleCanonical = () => {
    if (!subscriberThing?.variables) return;

    const newCanonical = !subscriberThing.variables.canonical;
    handleUpdateSubscriberVariables({ canonical: newCanonical });
  };

  // Example: Add flag
  const handleAddFlag = () => {
    handleUpdateSubscriberVariables({
      flag: "red",
      flaggedAt: new Date().toISOString(),
    });
  };

  // Handler for alert configuration from AlertManager
  const handleAlertSave = async (alertConfig) => {
    console.log("ThingBug: handleAlertSave called with", alertConfig);
    console.log("ThingBug: subscriberThing", subscriberThing);
    console.log("ThingBug: subscriberToken", subscriberToken);

    try {
      await handleUpdateSubscriberVariables({ alert: alertConfig });
      console.log(
        "ThingBug: Alert configuration saved successfully:",
        alertConfig
      );
    } catch (e) {
      console.error("ThingBug: Error saving alert configuration:", e);
      setError("Failed to save alert configuration");
    }
  };

  const containerStyle = {
    backgroundColor: "#f9f9f9",
    border: "1px solid #ddd",
    borderRadius: "8px",
//    padding: "16px",
  padding: window.innerWidth <= 768 ? "8px" : "16px", // REDUCED from "16px" on mobile
    marginTop: "8px",
    marginBottom: "8px",
    animation: "slideDown 0.3s ease-out",
  };

  const headerStyle = {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "16px",
    paddingBottom: "12px",
    borderBottom: "1px solid #e0e0e0",
  };

  const titleStyle = {
    fontSize: "16px",
    fontWeight: "600",
    color: "#333",
    display: "flex",
    alignItems: "center",
    gap: "8px",
  };

  const closeButtonStyle = {
    padding: "6px 12px",
    backgroundColor: "#fff",
    border: "1px solid #ddd",
    borderRadius: "4px",
    cursor: "pointer",
    fontSize: "13px",
    color: "#666",
    fontWeight: "500",
  };

  const debugLinkStyle = {
    fontSize: "13px",
    color: "#1976d2",
    cursor: "pointer",
    textDecoration: "underline",
    marginTop: "12px",
    display: "inline-block",
  };

  return (
    <>
      {/*
<pre>{signalId}</pre>
<pre>{JSON.stringify(subscriberThing?.subject, null, 2)}</pre>
<pre>{JSON.stringify(subscriberToken, null, 2)}</pre>
*/}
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
          
          .thing-button:hover {
            background-color: #f5f5f5;
          }
        `}
      </style>

      <div style={containerStyle}>
        {/* Header */}
        <div style={headerStyle}>
          {/*
          <div style={titleStyle}>
            <span>⚙️ {signalId}</span>
</div>
*/}
          {/*
<div>
            <span>⚙️ {subscriberThing?.subject}</span>



            {subscriberThing?.uuid && (
              <span style={{ fontSize: "11px", color: "#999", fontWeight: "normal" }}>
                ({subscriberThing.uuid.substring(0, 8)}...)
              </span>
            )}
          </div>
*/}
          {/*
          {onClose && (
            <button
              style={closeButtonStyle}
              onClick={onClose}
              className="thing-button"
            >
              Close
            </button>
          )}
*/}

          <div
            style={{
              fontSize: "11px",
              color: "#999",
              marginBottom: "8px",
              fontFamily: "monospace",
            }}
          >
            signal {signalId}
          </div>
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
        </div>

        {/* Loading/Error States */}
        {loading && (
          <div
            style={{
              color: "#666",
              fontSize: "14px",
              padding: "20px",
              textAlign: "center",
            }}
          >
            Loading thing data...
          </div>
        )}

        {error && (
          <div
            style={{
              color: "#d32f2f",
              marginBottom: "12px",
              fontSize: "14px",
              padding: "12px",
              backgroundColor: "#ffebee",
              borderRadius: "4px",
            }}
          >
            {error}
          </div>
        )}

        {/* Main Content - AlertManager shown by default */}
        {!loading && !error && subscriberThing && (
          <>
{!isAlert ? (            <AlertManager
              uuid={extractUuid(signalId)}
              signalId={signalId}
              alertType={alertType}
              subscriberThing={subscriberThing}
              //              onSave={handleAlertSave}
/>) : (<>No configurable options</>)}
            {/* Technical Details Link */}
            {/*
            <div style={{ marginTop: "16px", paddingTop: "12px", borderTop: "1px solid #e0e0e0" }}>
              <span
                style={debugLinkStyle}
                onClick={() => setShowDebug(!showDebug)}
                className="thing-button"
              >
                🔧 {showDebug ? 'Hide' : 'Show'} Technical Details
              </span>
            </div>
*/}
            {/* ThingDebug Component */}
            {showDebug && (
              <ThingDebug
                subscriptionThing={subscriptionThing}
                subscriberThing={subscriberThing}
                signalId={signalId}
                uuid={uuid}
                onClose={() => setShowDebug(false)}
                onToggleCanonical={handleToggleCanonical}
                onAddFlag={handleAddFlag}
                onForget={handleForget}
                loading={loading}
                error={error}
              />
            )}
          </>
        )}
        {/*
<pre>{JSON.stringify(subscriberThing, null, 2)}</pre>
*/}
        {/* No Data State */}
        {!loading && !error && !subscriberThing && (
          <div
            style={{
              color: "#999",
              fontSize: "14px",
              padding: "20px",
              textAlign: "center",
            }}
          >
            No thing data available
          </div>
        )}
      </div>
    </>
  );
}
