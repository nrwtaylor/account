import React, { useRef, useState, useEffect } from "react";
import { useMessages } from "./../util/MessagesContext";

export default function GetMoreBug(props) {
  const {
    direction = "future",
    position = "bottom",
    onGetMore,
    label = "GET MORE",
    token,
    signal,
    name
  } = props;

  const messagesContext = useMessages(signal?.id, signal);
  const { loadingPrior, loadingMore, getMorePrior, getMoreCurrent, lastFetchCount, lastFetchDirection } = messagesContext;

  const loading = direction === "past" ? loadingPrior : loadingMore;
  const handleGetMore = direction === "past" ? getMorePrior : getMoreCurrent;

  const [endReached, setEndReached] = useState(false);
  const [waitingForUpdate, setWaitingForUpdate] = useState(false);

  useEffect(() => {
    if (lastFetchCount === undefined || lastFetchCount === null) return;
    const expectedDirection = direction === "past" ? -1 : 1;
    if (lastFetchDirection === expectedDirection && lastFetchCount === 0) {
      setEndReached(true);
    }
  }, [lastFetchCount, lastFetchDirection]);

  // Set waiting when loading starts
  useEffect(() => {
    if (loading) {
      setWaitingForUpdate(true);
    }
  }, [loading]);

  // Clear waiting shortly after loading finishes
  useEffect(() => {
    if (loading) return;
    const timeout = setTimeout(() => setWaitingForUpdate(false), 300);
    return () => clearTimeout(timeout);
  }, [loading]);

  const showLoading = loading || waitingForUpdate;

  const handleClick = () => {
    if (!showLoading && signal && !endReached) {
      handleGetMore(signal);
    }
  };

  if (endReached) {
    return (
      <div style={{ padding: "10px 0", textAlign: "center" }}>
        <span style={{
          fontSize: "12px",
          color: "#aaaaaa",
          fontStyle: "italic",
        }}>
          {direction === "past" ? "— beginning of history —" : "— no further events —"}
        </span>
      </div>
    );
  }

  const buttonStyle = {
    padding: "8px 16px",
    backgroundColor: showLoading ? "#cccccc" : "#6f6f6f",
    color: "#ffffff",
    border: "none",
    borderRadius: "5px",
    cursor: showLoading ? "default" : "pointer",
    fontSize: "14px",
    fontWeight: "500",
    transition: "background-color 0.2s",
    display: "inline-flex",
    alignItems: "center",
    gap: "8px",
  };

  return (
    <div style={{ padding: "10px 0", textAlign: "center" }}>
      <button
        onClick={handleClick}
        disabled={showLoading}
        style={buttonStyle}
        onMouseEnter={(e) => {
          if (!showLoading) e.currentTarget.style.backgroundColor = "#5a5a5a";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.backgroundColor = showLoading ? "#cccccc" : "#6f6f6f";
        }}
      >
        {showLoading && (
          <span style={{
            width: "12px",
            height: "12px",
            border: "2px solid #ffffff",
            borderTopColor: "transparent",
            borderRadius: "50%",
            display: "inline-block",
            animation: "spin 0.7s linear infinite",
          }} />
        )}
        {showLoading ? "Loading..." : label}
      </button>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
