// LoadingIndicator.js
import React from "react";

/*

// Fills parent container
<LoadingIndicator />

// Specific height
<LoadingIndicator height="200px" />

// Minimum height
<LoadingIndicator minHeight="60px" />

// Custom styling
<LoadingIndicator style={{ borderRadius: "8px", backgroundColor: "#f5f5f5" }} />


*/

export default function LoadingIndicator({ 
  height = "100%", 
  style = {},
  minHeight = "40px"
}) {
  const skeletonStyle = {
    width: "100%",
    height: height,
    minHeight: minHeight,
    backgroundColor: "#e0e0e0",
    borderRadius: "4px",
    animation: "pulse 1.5s ease-in-out infinite",
    ...style,
  };

  return (
    <>
      <style>
        {`
          @keyframes pulse {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.5; }
          }
        `}
      </style>
      <div style={skeletonStyle}></div>
    </>
  );
}
