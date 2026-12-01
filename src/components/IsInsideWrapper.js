import React, { useState, useEffect, useRef } from "react";

const IsInsideWrapper = ({ children, onThingReport }) => {
  const [cursorPosition, setCursorPosition] = useState({ x: 0, y: 0 });
  const [isInside, setIsInside] = useState(false);
  const targetRef = useRef(null);

  useEffect(() => {
    const handleMouseMove = (event) => {
      setCursorPosition({ x: event.clientX, y: event.clientY });

      if (targetRef.current) {
        const rect = targetRef.current.getBoundingClientRect();
        setIsInside(
          event.clientX >= rect.left &&
            event.clientX <= rect.right &&
            event.clientY >= rect.top &&
            event.clientY <= rect.bottom
        );
      }
    };

    // Add event listener for mouse movement
    window.addEventListener("mousemove", handleMouseMove);

    // Cleanup the event listener on component unmount
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
    };
  }, []);

  useEffect(() => {
    if (isInside == null) {
      return;
    }
    console.debug("IsInsideWrapper isInside", isInside);
    if (onThingReport) {
      onThingReport({ isInside: isInside });
    }
  }, [isInside]);

  return (
    <div ref={targetRef} style={{ position: "relative" }}>
      {children}

      {/*      <div style={{ position: 'absolute', top: cursorPosition.y, left: cursorPosition.x, background: 'red', width: '10px', height: '10px', borderRadius: '50%' }}></div>
      <p>Mouse is inside: {isInside ? 'Yes' : 'No'}</p>
*/}
    </div>
  );
};

export default IsInsideWrapper;
