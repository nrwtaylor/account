import React, { useRef, useState, useEffect } from "react";

/**
 * GetLessBug - A dynamic button that appears once in the message stream
 * to hide/collapse messages. Used to reduce clutter after loading many messages.
 * Position determines behavior:
 * - At top: hides prior messages
 * - In middle: hides messages in that section
 * - At bottom: hides future messages
 */
export default function GetLessBug(props) {
  const { 
    position = "top", // "top", "middle", "bottom"
    onGetLess, 
    label = "HIDE MESSAGES",
    token 
  } = props;


  const [index, setIndex] = useState();
  const [show, setShow] = useState(false);
  const [cursorIndex, setCursorIndex] = useState();
  const [isInside, setIsInside] = useState(false);
  const targetRef = useRef(null);
  const [timeoutId, setTimeoutId] = useState(null);
  const duration = 500;


  const handleClick = () => {
    if (onGetLess) {
      onGetLess(position);
    }
  };

  const buttonStyle = {
    padding: "8px 16px",
    backgroundColor: "#6f6f6f",
    color: "#ffffff",
    border: "none",
    borderRadius: "5px",
    cursor: "pointer",
    fontSize: "14px",
    fontWeight: "500",
    transition: "background-color 0.2s",
  };

  return (
      <div ref={targetRef} style={{ padding: "10px 0", textAlign: "center" }}>
        {show && (
          <button 
            onClick={handleClick}
            style={buttonStyle}
            onMouseEnter={(e) => {
              e.target.style.backgroundColor = "#5a5a5a";
            }}
            onMouseLeave={(e) => {
              e.target.style.backgroundColor = "#6f6f6f";
            }}
          >
            {label}
          </button>
        )}
      </div>
  );
}
