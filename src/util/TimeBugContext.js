import React, { createContext, useContext, useState, useRef, useEffect, useCallback } from 'react';

const TimeBugContext = createContext();

export const TimeBugProvider = ({ children }) => {
  const [count, setCount] = useState(0);
  const [closestChildIndex, setClosestChildIndex] = useState();
  const [visibleIndexes, setVisibleIndexes] = useState([]);
  const [timeBugCount, setTimeBugCount] = useState(0);
  const [interactedIndex, setInteractedIndex] = useState(null);
  const [isTouchActive, setIsTouchActive] = useState(false);
  const [cursorIndex, setCursorIndex] = useState(null);

  const registryRef = useRef({});
  const scrollRafRef = useRef(null);
  const mouseMoveRafRef = useRef(null);
  const isTouchActiveRef = useRef(false);
  const touchLockedIndexRef = useRef(null);

  useEffect(() => {
    isTouchActiveRef.current = isTouchActive;
  }, [isTouchActive]);

  const registerTimeBug = useCallback((index, ref) => {
    registryRef.current[index] = ref;
  }, []);

  const unregisterTimeBug = useCallback((index) => {
    delete registryRef.current[index];
  }, []);

  // Pick the TimeBug closest to targetY in the viewport
  const pickClosest = useCallback((targetY) => {
    let bestIndex = null;
    let bestDistance = Infinity;

    Object.entries(registryRef.current).forEach(([idx, ref]) => {
      if (!ref?.current) return;
      const rect = ref.current.getBoundingClientRect();
      const centerY = rect.top + rect.height / 2;
      const distance = Math.abs(centerY - targetY);
      if (distance < bestDistance) {
        bestDistance = distance;
        bestIndex = Number(idx);
      }
    });

    return bestIndex;
  }, []);

  // Find which registered ref a point is inside
  const pickAtPoint = useCallback((clientX, clientY) => {
    let foundIndex = null;
    Object.entries(registryRef.current).forEach(([idx, ref]) => {
      if (!ref?.current) return;
      const rect = ref.current.getBoundingClientRect();
      const inside =
        clientX >= rect.left &&
        clientX <= rect.right &&
        clientY >= rect.top &&
        clientY <= rect.bottom;
      if (inside) foundIndex = Number(idx);
    });
    return foundIndex;
  }, []);

  // Single scroll listener
  useEffect(() => {
    const handleScroll = () => {
      if (scrollRafRef.current) cancelAnimationFrame(scrollRafRef.current);
      scrollRafRef.current = requestAnimationFrame(() => {
        const best = pickClosest(window.innerHeight * 0.4);
        if (best !== null) setCursorIndex(best);
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (scrollRafRef.current) cancelAnimationFrame(scrollRafRef.current);
    };
  }, [pickClosest]);

  // Single mousemove listener
  useEffect(() => {
    const handleMouseMove = (event) => {
      if (isTouchActiveRef.current) return;
      if (mouseMoveRafRef.current) cancelAnimationFrame(mouseMoveRafRef.current);

      mouseMoveRafRef.current = requestAnimationFrame(() => {
        const found = pickAtPoint(event.clientX, event.clientY);
        if (found !== null) setCursorIndex(found);
      });
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      if (mouseMoveRafRef.current) cancelAnimationFrame(mouseMoveRafRef.current);
    };
  }, [pickAtPoint]);

  // Single touch listener
  useEffect(() => {
    const handleTouchStart = (event) => {
      isTouchActiveRef.current = true;
      setIsTouchActive(true);

      const touch = event.touches[0];
      const found = pickAtPoint(touch.clientX, touch.clientY);

      if (found !== null) {
        touchLockedIndexRef.current = found;
        setInteractedIndex(found);
      }
    };

    const handleTouchEnd = () => {
      if (touchLockedIndexRef.current !== null) {
        setCursorIndex(touchLockedIndexRef.current);

        setTimeout(() => {
          setInteractedIndex(null);
          touchLockedIndexRef.current = null;
        }, 400);
      }

      setTimeout(() => {
        isTouchActiveRef.current = false;
        setIsTouchActive(false);
      }, 200);
    };

    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchend', handleTouchEnd);
    return () => {
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, [pickAtPoint]);

  return (
    <TimeBugContext.Provider value={{
      timeBugCount, setTimeBugCount,
      count, setCount,
      visibleIndexes, setVisibleIndexes,
      closestChildIndex, setClosestChildIndex,
      interactedIndex, setInteractedIndex,
      isTouchActive, setIsTouchActive,
      cursorIndex, setCursorIndex,
      registerTimeBug,
      unregisterTimeBug,
    }}>
      {children}
    </TimeBugContext.Provider>
  );
};

export const useTimeBug = () => useContext(TimeBugContext);
