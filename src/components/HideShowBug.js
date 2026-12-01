import React, { useState } from "react";

/**
 * HideShowBug - A toggle button that hides/shows messages in one direction
 * @param {string} direction - "past" or "future" - which messages to hide
 * @param {function} onToggle - Callback when hide/show state changes
 */
export default function HideShowBug(props) {
  const { direction = "past", onToggle, initialHidden = false } = props;
  const [isHidden, setIsHidden] = useState(initialHidden);

  const handleClick = () => {
    const newState = !isHidden;
    setIsHidden(newState);
    if (onToggle) {
      onToggle(direction, newState);
    }
  };

  const label = direction === "past" 
    ? (isHidden ? "Show Past" : "Hide Past")
    : (isHidden ? "Show Future" : "Hide Future");

  const buttonStyle = {
    padding: "4px 12px",
    backgroundColor: isHidden ? "#ff9800" : "#6f6f6f",
    color: "#ffffff",
    border: "none",
    borderRadius: "5px",
    cursor: "pointer",
    fontSize: "12px",
    fontWeight: "500",
    transition: "background-color 0.2s",
    margin: "5px",
  };

  return (
    <div style={{ textAlign: "center", padding: "5px 0" }}>
      <button
        onClick={handleClick}
        style={buttonStyle}
        onMouseEnter={(e) => {
          e.target.style.backgroundColor = isHidden ? "#f57c00" : "#5a5a5a";
        }}
        onMouseLeave={(e) => {
          e.target.style.backgroundColor = isHidden ? "#ff9800" : "#6f6f6f";
        }}
      >
        {label}
      </button>
    </div>
  );
}
