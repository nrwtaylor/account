import React from "react";

/**
 * ThingDebug - Component for displaying technical thing data
 * Shows subscription/subscriber things, variables, and debug information
 * 
 * @param {object} subscriptionThing - The subscription thing object
 * @param {object} subscriberThing - The subscriber thing object
 * @param {string} signalId - The signal ID
 * @param {string} uuid - The UUID
 * @param {function} onClose - Handler for closing the debug panel
 * @param {function} onToggleCanonical - Handler for toggling canonical status
 * @param {function} onAddFlag - Handler for adding a flag
 * @param {function} onForget - Handler for wiping subscriber thing
 * @param {boolean} loading - Loading state
 * @param {string} error - Error message
 */
export default function ThingDebug({
  subscriptionThing,
  subscriberThing,
  signalId,
  uuid,
  onClose,
  onToggleCanonical,
  onAddFlag,
  onForget,
  loading,
  error,
}) {
  const containerStyle = {
    backgroundColor: "#fafafa",
    border: "2px solid #666",
    borderRadius: "8px",
    padding: "16px",
    marginTop: "12px",
    animation: "slideDown 0.3s ease-out",
  };

  const headerStyle = {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "16px",
    paddingBottom: "12px",
    borderBottom: "2px solid #ddd",
  };

  const titleStyle = {
    fontSize: "16px",
    fontWeight: "700",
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

  const sectionStyle = {
    marginBottom: "16px",
    padding: "12px",
    backgroundColor: "#fff",
    borderRadius: "6px",
    border: "1px solid #e0e0e0",
  };

  const sectionTitleStyle = {
    fontSize: "14px",
    fontWeight: "600",
    marginBottom: "8px",
  };

  const preStyle = {
    backgroundColor: "#f5f5f5",
    padding: "10px",
    borderRadius: "4px",
    border: "1px solid #e0e0e0",
    fontSize: "11px",
    overflow: "auto",
    maxHeight: "200px",
    fontFamily: "monospace",
    margin: 0,
  };

  const buttonStyle = {
    padding: "6px 12px",
    margin: "4px 4px 4px 0",
    backgroundColor: "#fff",
    border: "1px solid #ddd",
    borderRadius: "4px",
    cursor: "pointer",
    fontSize: "12px",
    color: "#333",
  };

  const badgeStyle = (isCanonical) => ({
    padding: "4px 8px",
    backgroundColor: isCanonical ? "#e8f5e9" : "#fff3e0",
    color: isCanonical ? "#2e7d32" : "#e65100",
    borderRadius: "4px",
    fontSize: "11px",
    fontWeight: "600",
    display: "inline-block",
    marginTop: "6px",
  });

  return (
    <>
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
              max-height: 2000px;
            }
          }
          
          .debug-button:hover {
            background-color: #f5f5f5;
          }
        `}
      </style>

      <div style={containerStyle}>
        <div style={headerStyle}>
          <div style={titleStyle}>
            <span>🔧 Technical Details</span>
          </div>
          {onClose && (
            <button
              style={closeButtonStyle}
              onClick={onClose}
              className="debug-button"
            >
              Close
            </button>
          )}
        </div>

        <div>
          {loading && <div style={{ color: "#666", fontSize: "14px" }}>Loading thing data...</div>}

          {error && (
            <div style={{ color: "#d32f2f", marginBottom: "12px", fontSize: "14px" }}>{error}</div>
          )}

          {!loading && !error && (
            <>
              {/* Signal and UUID Info */}
              <div style={sectionStyle}>
                <div style={{ fontSize: "12px", color: "#666", marginBottom: "4px" }}>
                  <strong>Signal:</strong> {signalId}
                </div>
                <div style={{ fontSize: "12px", color: "#666" }}>
                  <strong>UUID:</strong> {uuid}
                </div>
              </div>

              {/* Subscription Thing Info */}
              {subscriptionThing ? (
                <div style={sectionStyle}>
                  <div style={{ ...sectionTitleStyle, color: "#1565c0" }}>
                    Subscription Thing (Read-Only)
                  </div>
                  <div style={{ fontSize: "12px", color: "#666" }}>
                    <strong>Subject:</strong> {subscriptionThing?.thing?.subject || subscriptionThing?.subject}
                  </div>
                  {subscriptionThing?.variables?.canonical !== undefined && (
                    <div style={badgeStyle(subscriptionThing.variables.canonical)}>
                      {subscriptionThing.variables.canonical ? "CANONICAL" : "DUPLICATE"}
                    </div>
                  )}
                </div>
              ) : (
                <div style={{ ...sectionStyle, color: "#999" }}>
                  No subscription thing found
                </div>
              )}

              {/* Subscriber Thing Info */}
              {subscriberThing ? (
                <div style={sectionStyle}>
                  <div style={{ ...sectionTitleStyle, color: "#6a1b9a" }}>
                    Subscriber Thing (Read/Write)
                  </div>
                  <div style={{ fontSize: "12px", color: "#666", marginBottom: "8px" }}>
                    <strong>Subject:</strong> {subscriberThing.subject}
                  </div>
                  {subscriberThing.variables?.canonical !== undefined && (
                    <div style={badgeStyle(subscriberThing.variables.canonical)}>
                      {subscriberThing.variables.canonical ? "CANONICAL" : "DUPLICATE"}
                    </div>
                  )}

                  {/* Action buttons */}
                  <div style={{ marginTop: "12px", paddingTop: "12px", borderTop: "1px solid #e0e0e0" }}>
                    <button
                      style={buttonStyle}
                      className="debug-button"
                      onClick={onToggleCanonical}
                    >
                      Toggle Canonical
                    </button>
                    <button
                      style={buttonStyle}
                      className="debug-button"
                      onClick={onAddFlag}
                    >
                      Add Flag
                    </button>
                  </div>
                </div>
              ) : (
                <div style={{ ...sectionStyle, color: "#999" }}>
                  No subscriber thing found
                </div>
              )}

              {/* Variables for subscription thing */}
              {subscriptionThing?.variables && (
                <details style={{ marginTop: "12px" }}>
                  <summary
                    style={{
                      cursor: "pointer",
                      fontWeight: "600",
                      fontSize: "13px",
                      color: "#1565c0",
                      userSelect: "none",
                      padding: "8px",
                      backgroundColor: "#e3f2fd",
                      borderRadius: "4px",
                    }}
                  >
                    ▶ Subscription Thing Variables
                  </summary>
                  <pre style={{ ...preStyle, marginTop: "8px" }}>
                    {JSON.stringify(subscriptionThing.variables, null, 2)}
                  </pre>
                </details>
              )}

              {/* Variables for subscriber thing */}
              {subscriberThing?.variables && (
                <details style={{ marginTop: "12px" }}>
                  <summary
                    style={{
                      cursor: "pointer",
                      fontWeight: "600",
                      fontSize: "13px",
                      color: "#6a1b9a",
                      userSelect: "none",
                      padding: "8px",
                      backgroundColor: "#f3e5f5",
                      borderRadius: "4px",
                    }}
                  >
                    ▶ Subscriber Thing Variables
                  </summary>
                  <pre style={{ ...preStyle, marginTop: "8px" }}>
                    {JSON.stringify(subscriberThing.variables, null, 2)}
                  </pre>
                </details>
              )}

              {/* Full subscription thing */}
              {subscriptionThing && (
                <details style={{ marginTop: "12px" }}>
                  <summary
                    style={{
                      cursor: "pointer",
                      fontWeight: "600",
                      fontSize: "13px",
                      color: "#666",
                      userSelect: "none",
                      padding: "8px",
                      backgroundColor: "#f5f5f5",
                      borderRadius: "4px",
                    }}
                  >
                    ▶ Full Subscription Thing Data
                  </summary>
                  <pre style={{ ...preStyle, marginTop: "8px" }}>
                    {JSON.stringify(subscriptionThing, null, 2)}
                  </pre>
                </details>
              )}

              {/* Full subscriber thing */}
              {subscriberThing && (
                <details style={{ marginTop: "12px" }}>
                  <summary
                    style={{
                      cursor: "pointer",
                      fontWeight: "600",
                      fontSize: "13px",
                      color: "#666",
                      userSelect: "none",
                      padding: "8px",
                      backgroundColor: "#f5f5f5",
                      borderRadius: "4px",
                    }}
                  >
                    ▶ Full Subscriber Thing Data
                  </summary>
                  <pre style={{ ...preStyle, marginTop: "8px" }}>
                    {JSON.stringify(subscriberThing, null, 2)}
                  </pre>
                </details>
              )}

              {/* Wipe button */}
              <div style={{ marginTop: "16px", paddingTop: "16px", borderTop: "2px solid #ddd" }}>
                <button
                  style={{
                    ...buttonStyle,
                    backgroundColor: "#ffebee",
                    borderColor: "#ef5350",
                    color: "#c62828",
                    fontWeight: "600",
                  }}
                  className="debug-button"
                  onClick={onForget}
                >
                  🗑️ Wipe Subscriber Thing
                </button>
              </div>

              {/* Cache info */}
              <div
                style={{
                  marginTop: "12px",
                  fontSize: "11px",
                  color: "#999",
                  fontStyle: "italic",
                  textAlign: "center",
                }}
              >
                ✓ Both things cached in ThingContext
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}
