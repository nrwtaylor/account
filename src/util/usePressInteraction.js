import { useState, useRef } from 'react';

/**
 * Custom hook for handling short tap vs long press interactions
 * @param {Object} options
 * @param {Function} options.onShortPress - Callback for short press/tap
 * @param {Function} options.onLongPress - Callback for long press
 * @param {number} options.longPressDuration - Duration in ms for long press (default 500)
 * @returns {Object} Handler functions and state for the interaction
 */
export function usePressInteraction({ 
  onShortPress, 
  onLongPress, 
  longPressDuration = 500 
}) {
  const [isPressing, setIsPressing] = useState(false);
  const [pressProgress, setPressProgress] = useState(0);
  const touchStartPos = useRef({ x: 0, y: 0 });
  const pressTimer = useRef(null);
  const intervalTimer = useRef(null);
  const longPressTriggered = useRef(false);  // Track if long press was triggered
  
  const derphandlePressStart = (e) => {
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    touchStartPos.current = { x: clientX, y: clientY };
    
    setIsPressing(true);
    setPressProgress(0);
    longPressTriggered.current = false;  // Reset flag
    
    intervalTimer.current = setInterval(() => {
      setPressProgress(prev => Math.min(prev + (100 / (longPressDuration / 10)), 100));
    }, 10);
    
    pressTimer.current = setTimeout(() => {
      clearInterval(intervalTimer.current);
      intervalTimer.current = null;
      setIsPressing(false);
      setPressProgress(0);
      longPressTriggered.current = true;  // Mark that long press happened
      
      if (navigator.vibrate) {
        navigator.vibrate(50);
      }
      
      if (onLongPress) {
        onLongPress(e);
      }
    }, longPressDuration);
  };
  

const handlePressStart = (e) => {
  // Prevent mouse events if this is a touch event
  if (e.type === 'touchstart') {
    e.preventDefault();
  }
  
  console.log('Press start:', e.type);
  const clientX = e.touches ? e.touches[0].clientX : e.clientX;
  const clientY = e.touches ? e.touches[0].clientY : e.clientY;
  touchStartPos.current = { x: clientX, y: clientY };
  
  setIsPressing(true);
  setPressProgress(0);
  longPressTriggered.current = false;
  
  intervalTimer.current = setInterval(() => {
    setPressProgress(prev => Math.min(prev + (100 / (longPressDuration / 10)), 100));
  }, 10);
  
  pressTimer.current = setTimeout(() => {
    console.log('Long press triggered');
    clearInterval(intervalTimer.current);
    intervalTimer.current = null;
    setIsPressing(false);
    setPressProgress(0);
    longPressTriggered.current = true;
    
    if (navigator.vibrate) {
      navigator.vibrate(50);
    }
    
    if (onLongPress) {
      onLongPress(e);
    }
  }, longPressDuration);
};

const handlePressEnd = (e) => {
  // Prevent mouse events if this is a touch event
  if (e.type === 'touchend') {
    e.preventDefault();
  }
  
  console.log('Press end:', e.type, 'isPressing:', isPressing, 'longPressTriggered:', longPressTriggered.current);
  
  if (pressTimer.current) {
    clearTimeout(pressTimer.current);
    pressTimer.current = null;
  }
  if (intervalTimer.current) {
    clearInterval(intervalTimer.current);
    intervalTimer.current = null;
  }
  
  if (isPressing && !longPressTriggered.current) {
    console.log('SHORT PRESS TRIGGERED');
    if (onShortPress) {
      onShortPress(e);
    }
  }
  
  setIsPressing(false);
  setPressProgress(0);
  longPressTriggered.current = false;
};



const derp2handlePressStart = (e) => {
  console.log('usePressInteraction Press start:', e.type); // Debug
  const clientX = e.touches ? e.touches[0].clientX : e.clientX;
  const clientY = e.touches ? e.touches[0].clientY : e.clientY;
  touchStartPos.current = { x: clientX, y: clientY };
  
  setIsPressing(true);
  setPressProgress(0);
  longPressTriggered.current = false;
  
  intervalTimer.current = setInterval(() => {
    setPressProgress(prev => Math.min(prev + (100 / (longPressDuration / 10)), 100));
  }, 10);
  
  pressTimer.current = setTimeout(() => {
    console.log('usePressInteraction Long press triggered'); // Debug
    clearInterval(intervalTimer.current);
    intervalTimer.current = null;
    setIsPressing(false);
    setPressProgress(0);
    longPressTriggered.current = true;
    
    if (navigator.vibrate) {
      navigator.vibrate(50);
    }
    
    if (onLongPress) {
      onLongPress(e);
    }
  }, longPressDuration);
};

const derp2handlePressEnd = (e) => {
  console.log('usePressInteraction Press end:', e.type, 'isPressing:', isPressing, 'longPressTriggered:', longPressTriggered.current); // Debug
  
  if (pressTimer.current) {
    clearTimeout(pressTimer.current);
    pressTimer.current = null;
  }
  if (intervalTimer.current) {
    clearInterval(intervalTimer.current);
    intervalTimer.current = null;
  }
  
  if (isPressing && !longPressTriggered.current) {
    console.log('usePressInteraction SHORT PRESS TRIGGERED'); // Debug
    if (onShortPress) {
      onShortPress(e);
    }
  }
  
  setIsPressing(false);
  setPressProgress(0);
  longPressTriggered.current = false;
};




  const derphandlePressEnd = (e) => {
    // Clear timers
    if (pressTimer.current) {
      clearTimeout(pressTimer.current);
      pressTimer.current = null;
    }
    if (intervalTimer.current) {
      clearInterval(intervalTimer.current);
      intervalTimer.current = null;
    }
    
    // Only trigger short press if we were pressing AND long press didn't trigger
    if (isPressing && !longPressTriggered.current) {
      if (onShortPress) {
        onShortPress(e);
      }
    }
    
    setIsPressing(false);
    setPressProgress(0);
    longPressTriggered.current = false;
  };
  
  const handlePressMove = (e) => {
    if (pressTimer.current) {
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      
      const deltaX = Math.abs(clientX - touchStartPos.current.x);
      const deltaY = Math.abs(clientY - touchStartPos.current.y);
      
      // Cancel if user moves more than 10px
      if (deltaX > 10 || deltaY > 10) {
        if (pressTimer.current) {
          clearTimeout(pressTimer.current);
          pressTimer.current = null;
        }
        if (intervalTimer.current) {
          clearInterval(intervalTimer.current);
          intervalTimer.current = null;
        }
        setIsPressing(false);
        setPressProgress(0);
        longPressTriggered.current = false;
      }
    }
  };
  
  const getBackgroundStyle = (baseColor = 'rgba(240, 193, 53, 0.2)') => {
    if (!isPressing) return 'transparent';
    return `linear-gradient(to right, ${baseColor} ${pressProgress}%, transparent ${pressProgress}%)`;
  };
  
  return {
    isPressing,
    pressProgress,
    handlers: {
      onTouchStart: handlePressStart,
      onTouchEnd: handlePressEnd,
      onTouchMove: handlePressMove,
      onMouseDown: handlePressStart,
      onMouseUp: handlePressEnd,
      onMouseMove: handlePressMove,
      onMouseLeave: handlePressEnd,
    },
    getBackgroundStyle,
  };
}
