import React, { useState, useEffect } from "react";
import { useInstruction } from "../util/InstructionContext";
import { useSubscriber } from "./../util/SubscriberContext";

function parseSubject(subject) {
  if (!subject) return null;
  const spaceIdx = subject.indexOf(" ");
  if (spaceIdx === -1) return null;
  const signalPart = subject.substring(0, spaceIdx);
  const remainder = subject.substring(spaceIdx + 1);
  const uuidMatch = signalPart.match(/^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})-(.+)$/i);
  if (!uuidMatch) return null;
  const uuid = uuidMatch[1];
  const key = uuidMatch[2];
  const parts = remainder.split(" ");
  const model = parts[0] || null;
  const horizon = parts[1] || "fixed-5m";
  const intervalMatch = model?.match(/(\d+m)/);
  const predictionInterval = intervalMatch ? intervalMatch[1] : "5m";
  return { uuid, key, model, modelType: "instruction", predictionInterval, horizon };
}

function getActionColor(action) {
  switch (action) {
    case "open":    return { bg: "#e8f5e9", border: "#4CAF50", text: "#2e7d32", dot: "#4CAF50" };
    case "repair":  return { bg: "#fff8e1", border: "#FF9800", text: "#e65100", dot: "#FF9800" };
    case "hold":    return { bg: "#e3f2fd", border: "#2196F3", text: "#1565c0", dot: "#2196F3" };
    case "wait":    return { bg: "#f5f5f5", border: "#9e9e9e", text: "#616161", dot: "#9e9e9e" };
    case "abandon": return { bg: "#ffebee", border: "#f44336", text: "#c62828", dot: "#f44336" };
    default:        return { bg: "#f5f5f5", border: "#9e9e9e", text: "#616161", dot: "#9e9e9e" };
  }
}

function pnlColor(val) {
  if (val == null) return "#333";
  if (val > 0)  return "#2e7d32";
  if (val < 0)  return "#c62828";
  return "#333";
}

function formatPnL(val) {
  if (val == null) return "—";
  return `${val >= 0 ? "+" : ""}$${parseFloat(val).toFixed(4)}`;
}

function formatPrice(val) {
  if (val == null) return "—";
  return `$${parseFloat(val).toFixed(4)}`;
}

function timeRemaining(intervalEnd) {
  if (!intervalEnd) return null;
  const ms = new Date(intervalEnd).getTime() - Date.now();
  if (ms <= 0) return "Expired";
  const s = Math.floor(ms / 1000);
  if (s < 60) return `${s}s`;
  return `${Math.floor(s / 60)}m ${s % 60}s`;
}

export default function InstructionCard({ message, onClose, isVisible = true }) {
  const { apiKey } = useSubscriber();
  const [timeLeft, setTimeLeft]                   = useState(null);
  const [justUpdated, setJustUpdated]             = useState(false);
  const [revealerOpen, setRevealerOpen]           = useState(false);
  const [responseRevealerOpen, setResponseRevealerOpen] = useState(false);
  const [isMobile] = useState(window.innerWidth < 768);

  const parsed          = parseSubject(message?.subject);
  const slug            = parsed?.key ?? null;
  const thingInstruction = message?.thingData?.variables?.instruction;
  const signalUrl       = thingInstruction?.signalUrl ?? null;

  // Subscribe to InstructionContext — polls signalUrl directly when visible
  const { instruction: ctxInstruction, loading, error } = useInstruction(slug, signalUrl, isVisible);

  // Use live context data if available, fall back to Thing snapshot
  const liveInstruction = ctxInstruction ?? thingInstruction;

  // The nested instruction detail (pricing, rationale, fills)
  const inst = liveInstruction?.instruction ?? null;

  // Top-level fields
  const intervalEnd   = liveInstruction?.intervalEnd   ?? null;
  const instructionAt = liveInstruction?.instructionAt ?? null;
  const action        = inst?.action ?? liveInstruction?.lastAction ?? null;
  const rationale     = inst?.rationale ?? null;
  const colors        = getActionColor(action);

  // Pricing — on the nested instruction object
  const upAsk    = inst?.upAsk    ?? null;
  const downAsk  = inst?.downAsk  ?? null;
  const totalAsk = inst?.totalAsk ?? null;
  const netEdge  = inst?.netEdge  ?? null;

  // Book state
  const book = liveInstruction?.book ? {
    upShares:   liveInstruction.book.upShares   ?? 0,
    downShares: liveInstruction.book.downShares ?? 0,
    totalCost:  liveInstruction.book.totalCost  ?? 0,
    upPnL:      liveInstruction.book.upPnL      ?? 0,
    downPnL:    liveInstruction.book.downPnL    ?? 0,
    worstPnL:   liveInstruction.book.worstPnL   ?? 0,
  } : null;

  // Flash green on update
  useEffect(() => {
    if (!instructionAt) return;
    setJustUpdated(true);
    const id = setTimeout(() => setJustUpdated(false), 1000);
    return () => clearTimeout(id);
  }, [instructionAt]);

  // Countdown timer
  useEffect(() => {
    if (!intervalEnd) return;
    const tick = () => setTimeLeft(timeRemaining(intervalEnd));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [intervalEnd]);

  const containerStyle = {
    backgroundColor: "#fff",
    border: "1px solid #e0e0e0",
    borderRadius: "8px",
    padding: isMobile ? "8px" : "16px",
    marginTop: isMobile ? "0" : "12px",
    fontFamily: "monospace",
  };

  const headerStyle = {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: isMobile ? "8px" : "14px",
  };

  const titleStyle = {
    fontSize: "13px",
    fontWeight: "700",
    color: "#333",
    textTransform: "uppercase",
    letterSpacing: "0.8px",
  };

  const CloseButton = () => (
    <button onClick={onClose} style={{ background: "none", border: "none", fontSize: "24px", cursor: "pointer", color: "#999", padding: "0 8px" }}>×</button>
  );

  if (!parsed && !liveInstruction) {
    return (
      <div style={containerStyle}>
        <div style={{ color: "#d32f2f", fontSize: "13px" }}>Could not parse instruction subject.</div>
      </div>
    );
  }

  if (loading && !liveInstruction) {
    return (
      <div style={containerStyle}>
        <div style={{ color: "#999", padding: "20px", textAlign: "center", fontSize: "13px" }}>Loading instruction...</div>
      </div>
    );
  }

  if (error && !liveInstruction) {
    return (
      <div style={containerStyle}>
        <div style={headerStyle}>
          <div style={titleStyle}>Instruction — {parsed?.key}</div>
          {onClose && <CloseButton />}
        </div>
        <div style={{ color: "#d32f2f", padding: "20px", textAlign: "center" }}>{error}</div>
      </div>
    );
  }

  return (
    <div style={containerStyle}>

      {/* Header */}
      <div style={headerStyle}>
        <div style={titleStyle}>
          Instruction — {(slug ?? liveInstruction?.slug ?? "").toUpperCase()}
        </div>
        {onClose && <CloseButton />}
      </div>

      {/* Action badge + timer */}
      <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "14px" }}>
        <div style={{
          display: "inline-flex", alignItems: "center", gap: "8px",
          backgroundColor: colors.bg,
          border: `1.5px solid ${colors.border}`,
          borderRadius: "6px",
          padding: "6px 14px",
        }}>
          <div style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: colors.dot }} />
          <span style={{ fontSize: "15px", fontWeight: "700", color: colors.text, letterSpacing: "1px" }}>
            {action?.toUpperCase() ?? "—"}
          </span>
        </div>

        {timeLeft && (
          <span style={{ fontSize: "12px", color: timeLeft === "Expired" ? "#c62828" : "#666", marginLeft: "auto" }}>
            ⏱ {timeLeft}
          </span>
        )}
      </div>

      {/* Rationale */}
      {rationale && (
        <div style={{ marginBottom: "14px", fontSize: "12px", color: "#555", backgroundColor: "#fafafa", border: "1px solid #eee", borderRadius: "4px", padding: "8px 10px", lineHeight: "1.5" }}>
          {rationale}
        </div>
      )}

      {/* Pricing row */}
      {(upAsk != null || downAsk != null) && (
        <div style={{ marginBottom: "14px" }}>
          <div style={{ fontSize: "10px", color: "#999", textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: "6px" }}>Pricing</div>
          <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
            {[
              { label: "UP ASK",    value: formatPrice(upAsk) },
              { label: "DOWN ASK",  value: formatPrice(downAsk) },
              { label: "TOTAL ASK", value: formatPrice(totalAsk) },
              {
                label: "NET EDGE",
                value: netEdge != null ? formatPrice(netEdge) : "—",
                color: netEdge != null ? pnlColor(netEdge) : "#333",
              },
            ].map(({ label, value, color = "#333" }) => (
              <div key={label} style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ fontSize: "9px", color: "#999", textTransform: "uppercase", letterSpacing: "0.5px" }}>{label}</span>
                <span style={{ fontSize: "13px", fontWeight: "600", color }}>{value}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Book state */}
      {book && (
        <div style={{ marginBottom: "14px" }}>
          <div style={{ fontSize: "10px", color: "#999", textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: "6px" }}>Book</div>
          <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
            {[
              { label: "UP PnL",      value: formatPnL(book.upPnL),    color: pnlColor(book.upPnL) },
              { label: "DOWN PnL",    value: formatPnL(book.downPnL),  color: pnlColor(book.downPnL) },
              { label: "WORST PnL",   value: formatPnL(book.worstPnL), color: pnlColor(book.worstPnL) },
              { label: "TOTAL COST",  value: `$${parseFloat(book.totalCost).toFixed(4)}`, color: "#333" },
              { label: "UP SHARES",   value: book.upShares,   color: "#333" },
              { label: "DOWN SHARES", value: book.downShares, color: "#333" },
            ].map(({ label, value, color }) => (
              <div key={label} style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ fontSize: "9px", color: "#999", textTransform: "uppercase", letterSpacing: "0.5px" }}>{label}</span>
                <span style={{ fontSize: "13px", fontWeight: "600", color }}>{value}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Meta row — window end, updated, model */}
      <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", marginBottom: "14px", fontSize: "11px", color: "#888" }}>
        {intervalEnd && (
          <span>Window ends: <strong style={{ color: "#333" }}>{new Date(intervalEnd).toLocaleTimeString()}</strong></span>
        )}
        {instructionAt && (
          <span style={{ color: justUpdated ? "#4CAF50" : "#888", transition: "color 0.5s ease" }}>
            Updated: <strong style={{ color: "#333" }}>{new Date(instructionAt).toLocaleTimeString()}</strong>
          </span>
        )}
        {(parsed?.model ?? liveInstruction?.model) && (
          <span>Model: <strong style={{ color: "#333" }}>{parsed?.model ?? liveInstruction?.model}</strong></span>
        )}
      </div>

      {/* GET request / response revealer */}
      {signalUrl && (
        <div style={{ marginTop: "12px", borderTop: "1px solid #eee", paddingTop: "8px" }}>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-start", gap: "8px" }}>

            <button
              onClick={() => setRevealerOpen(v => !v)}
              style={{ background: "none", border: "1px solid #ddd", borderRadius: "4px", padding: "4px 10px", fontSize: "11px", color: revealerOpen ? "#333" : "#888", cursor: "pointer", display: "flex", alignItems: "center", gap: "6px", flexShrink: 0 }}
            >
              <span>{revealerOpen ? "▾" : "▸"}</span>
              <span>GET request</span>
            </button>

            {revealerOpen && (
              <pre style={{ flexBasis: "100%", padding: "10px", backgroundColor: "#f5f5f5", borderRadius: "4px", fontSize: "11px", color: "#333", overflowX: "auto", whiteSpace: "pre-wrap", wordBreak: "break-all", margin: 0 }}>
                {[
                  `GET ${signalUrl}`,
                  apiKey ? `X-API-Key: ${apiKey}` : `X-API-Key: <your api key>`,
                ].join("\n")}
              </pre>
            )}

            <button
              onClick={() => setResponseRevealerOpen(v => !v)}
              style={{ background: "none", border: "1px solid #ddd", borderRadius: "4px", padding: "4px 10px", fontSize: "11px", color: responseRevealerOpen ? "#333" : "#888", cursor: "pointer", display: "flex", alignItems: "center", gap: "6px", flexShrink: 0 }}
            >
              <span>{responseRevealerOpen ? "▾" : "▸"}</span>
              <span>GET response</span>
            </button>

            {responseRevealerOpen && (
              <pre style={{ flexBasis: "100%", padding: "10px", backgroundColor: "#f0f4ff", borderRadius: "4px", fontSize: "11px", color: "#333", overflowX: "auto", whiteSpace: "pre-wrap", wordBreak: "break-all", margin: 0 }}>
                {liveInstruction ? JSON.stringify(liveInstruction, null, 2) : "No data yet."}
              </pre>
            )}

          </div>
        </div>
      )}
    </div>
  );
}
