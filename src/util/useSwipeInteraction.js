// util/useSwipeInteraction.js
import { useState, useRef, useCallback } from 'react';

export function useSwipeInteraction({
  onSwipeLeft,
  onSwipeRight,
  threshold = 80, // pixels to trigger action (~1 inch on mobile)
  cancelThreshold = 20, // vertical movement cancels swipe
  maxSwipe = 120, // maximum swipe distance
}) {
  const [swipeOffset, setSwipeOffset] = useState(0);
  const [isSwiping, setIsSwiping] = useState(false);
  
  const startPos = useRef({ x: 0, y: 0 });
  const currentOffset = useRef(0);
  const hasTriggered = useRef(false);

  const handleStart = useCallback((e) => {
    const touch = e.touches?.[0] || e;
    startPos.current = { x: touch.clientX, y: touch.clientY };
    currentOffset.current = 0;
    hasTriggered.current = false;
    setIsSwiping(false);
  }, []);

  const handleMove = useCallback((e) => {
    const touch = e.touches?.[0] || e;
    const deltaX = touch.clientX - startPos.current.x;
    const deltaY = touch.clientY - startPos.current.y;

    // Cancel if vertical scroll detected
    if (Math.abs(deltaY) > cancelThreshold && Math.abs(deltaY) > Math.abs(deltaX)) {
      return;
    }

    // Prevent vertical scroll during horizontal swipe
    if (Math.abs(deltaX) > 10) {
      e.preventDefault();
      setIsSwiping(true);
    }

    // Clamp to maxSwipe
    const clampedOffset = Math.max(-maxSwipe, Math.min(maxSwipe, deltaX));
    currentOffset.current = clampedOffset;
    setSwipeOffset(clampedOffset);

    // Trigger haptic at threshold (once per swipe)
    if (!hasTriggered.current && Math.abs(clampedOffset) >= threshold) {
      hasTriggered.current = true;
      if (navigator.vibrate) {
        navigator.vibrate(30);
      }
    }
  }, [cancelThreshold, maxSwipe, threshold]);

  const handleEnd = useCallback(() => {
    const offset = currentOffset.current;

    // Left swipe (negative offset) = Watch
    if (offset <= -threshold) {
      onSwipeLeft?.();
      if (navigator.vibrate) navigator.vibrate(50);
    } 
    // Right swipe (positive offset) = Remove
    else if (offset >= threshold) {
      onSwipeRight?.();
      if (navigator.vibrate) navigator.vibrate(50);
    }

    // Spring back
    setSwipeOffset(0);
    setIsSwiping(false);
    currentOffset.current = 0;
    hasTriggered.current = false;
  }, [threshold, onSwipeLeft, onSwipeRight]);

  const handlers = {
    onTouchStart: handleStart,
    onTouchMove: handleMove,
    onTouchEnd: handleEnd,
    onMouseDown: handleStart,
    onMouseMove: isSwiping ? handleMove : undefined,
    onMouseUp: handleEnd,
    onMouseLeave: handleEnd,
  };

  return {
    handlers,
    swipeOffset,
    isSwiping,
    getBackgroundStyle: () => ({
      transition: isSwiping ? 'none' : 'transform 0.3s ease-out',
    }),
  };
}
