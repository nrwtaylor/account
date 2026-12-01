import React, { useRef, useState, useEffect } from "react";
import { useSubscriber } from "./../util/SubscriberContext";
import { InView } from "react-intersection-observer";
import {
  humanIsoAge,
  formatTemporalOffset,
} from "stack-js/src/util/time";
import { useAuth } from "./../util/auth.js";
import InfoIcon from "@mui/icons-material/Info";
import Tooltip from "@mui/material/Tooltip";
import ChipButton from "components/ChipButton";
import ChipTextTransformer from "components/ChipTextTransformer";
import { useTimeBug } from "./../util/TimeBugContext";
import { useLens } from "./../util/LensContext";
import { useThing } from "./../util/ThingContext";
import { getSensorId } from "./../util/sensors";

export default function TimeBug(props) {
  const {
    uuid,
    collection,
    itemKey = "",
    mustShow,
    user,
    message,
    token: subscriptionToken,
    signal,
    onVisibilityChange,
    messageRef,
  } = props;

  // Context
  const { getThingBySubjectWithCreate } = useThing();
  const { token: subscriberToken } = useSubscriber();
  const { lens, isModal } = useLens();
  const auth = useAuth();
  const {
    count,
    setCount,
    visibleIndexes,
    setVisibleIndexes,
    timeBugCount,
    setTimeBugCount,
    interactedIndex,
    setInteractedIndex,
    isTouchActive,
    setIsTouchActive,
    cursorIndex,
    setCursorIndex,
    registerTimeBug,
    unregisterTimeBug,
  } = useTimeBug();

  // Local state
  const [subscriberThing, setSubscriberThing] = useState(null);
  const [show, setShow] = useState(false);
  const [index, setIndex] = useState(null);
  const [isInside, setIsInside] = useState(false);
  const [touchLocked, setTouchLocked] = useState(false);
  const [touchJustReleased, setTouchJustReleased] = useState(false);
  const [cursorIndexJustChanged, setCursorIndexJustChanged] = useState(false);
  const [timeText, setTimeText] = useState("");
  const [open, setOpen] = useState(false);

  // Refs
  const localTargetRef = useRef(null);
  const hoverTargetRef = messageRef || localTargetRef;
  const indexRef = useRef(null);
  const touchLockedRef = useRef(false);
  const prevCursorIndexRef = useRef(null);
  const cursorPosition = useRef({ x: 0, y: 0 });
  const isInsideRef = useRef(false);
  const cursorIndexRef = useRef(cursorIndex);

  // Sync refs
  useEffect(() => { indexRef.current = index; }, [index]);
  useEffect(() => { touchLockedRef.current = touchLocked; }, [touchLocked]);
  useEffect(() => { isInsideRef.current = isInside; }, [isInside]);
  useEffect(() => { cursorIndexRef.current = cursorIndex; }, [cursorIndex]);

  // Register with context scroll tracker
  useEffect(() => {
    if (index === null) return;
    registerTimeBug(index, localTargetRef);
    return () => unregisterTimeBug(index);
  }, [index]);

  // Fetch subscriber thing
  useEffect(() => {
    if (!subscriberToken || !getSensorId(uuid, collection, itemKey) || !uuid) return;

    const fetchThing = async () => {
      try {
        const result = await getThingBySubjectWithCreate(
          getSensorId(uuid, collection, itemKey),
          subscriberToken
        );
        setSubscriberThing(result);
      } catch (e) {
        console.error("TimeBug: Error fetching thing:", e);
      }
    };

    fetchThing();
  }, [uuid, collection, itemKey, subscriberToken]);

  // Track cursorIndex changes (cooldown)
  useEffect(() => {
    if (prevCursorIndexRef.current !== cursorIndex && cursorIndex !== null) {
      setCursorIndexJustChanged(true);
      const timeout = setTimeout(() => setCursorIndexJustChanged(false), 400);
      prevCursorIndexRef.current = cursorIndex;
      return () => clearTimeout(timeout);
    }
    prevCursorIndexRef.current = cursorIndex;
  }, [cursorIndex]);

  // ============================================================================
  // CORE LOGIC: Manage cursorIndex (which message gets the TimeBug)
  // ============================================================================
  useEffect(() => {
    if (isModal || index === null) return;

    // PRIORITY 1: This card is being interacted with
    if (interactedIndex === index && cursorIndex !== index) {
      setCursorIndex(index);
      return;
    }

    // PRIORITY 2: This card is being hovered
    if (isInside && !isTouchActive && cursorIndex !== index) {
      setCursorIndex(index);
      return;
    }

    // BLOCK: Don't interfere during any interaction
    if (interactedIndex !== null || isTouchActive || cursorIndexJustChanged || touchJustReleased) {
      return;
    }

    // VIEWPORT: Pick a message if current selection is invalid
    const isCurrentValid = cursorIndex !== null && visibleIndexes.includes(cursorIndex);
    if (!isCurrentValid && visibleIndexes.length > 0) {
      const best = visibleIndexes[visibleIndexes.length - 2] || visibleIndexes[0];
      if (best === index && cursorIndex !== index) {
        setCursorIndex(index);
      }
    }
  }, [
    index, isInside, interactedIndex, cursorIndex,
    visibleIndexes, isTouchActive, cursorIndexJustChanged,
    touchJustReleased, isModal,
  ]);

  // ============================================================================
  // SHOW LOGIC: Display TimeBug only if selected
  // ============================================================================
  useEffect(() => {
    if (isModal) return;
    const shouldShow = cursorIndex === index;
    setShow(shouldShow);
    if (onVisibilityChange) onVisibilityChange(shouldShow);
  }, [index, cursorIndex, isModal, onVisibilityChange]);

  // ============================================================================
  // ENFORCE: Only one TimeBug visible at a time
  // ============================================================================
  useEffect(() => {
    if (isModal) return;
    if (timeBugCount > 1 && cursorIndex !== index && !mustShow) {
      setShow(false);
    }
  }, [timeBugCount, cursorIndex, index, mustShow, isModal]);

  // ============================================================================
  // VISIBILITY TRACKING: Assign index and track viewport visibility
  // ============================================================================
  function handleInViewChange(inView) {
    if (inView && index === null) {
      setCount((prev) => {
        const newIndex = prev + 1;
        Promise.resolve(newIndex).then((i) => setIndex(i));
        return newIndex;
      });
      return;
    }
    if (inView) {
      setTimeBugCount((i) => i + 1);
    } else {
      setTimeBugCount((i) => Math.max(0, i - 1));
    }
  }

  // Manage visibleIndexes with IntersectionObserver
  useEffect(() => {
    if (index === null) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisibleIndexes((prev) =>
            prev.includes(index) ? prev : [...prev, index].sort((a, b) => a - b)
          );
        } else {
          setVisibleIndexes((prev) => prev.filter((i) => i !== index));
        }
      },
      { threshold: 0.1 }
    );

    if (localTargetRef.current) observer.observe(localTargetRef.current);

    return () => {
      observer.disconnect();
      setVisibleIndexes((prev) => prev.filter((i) => i !== index));
    };
  }, [index, setVisibleIndexes]);

  // ============================================================================
  // MOUSE & TOUCH HANDLERS
  // ============================================================================
  const handleMouseMove = (event) => {
    if (isTouchActive) return;
    cursorPosition.current = { x: event.clientX, y: event.clientY };

    if (hoverTargetRef.current && !isModal) {
      const rect = hoverTargetRef.current.getBoundingClientRect();
      const nowInside =
        event.clientX >= rect.left &&
        event.clientX <= rect.right &&
        event.clientY >= rect.top &&
        event.clientY <= rect.bottom;

      if (isInsideRef.current !== nowInside) {
        setIsInside(nowInside);
      }
    }
  };

  const handleTouchStart = (event) => {
    setIsTouchActive(true);
    const touch = event.touches[0];

    if (hoverTargetRef.current && !isModal) {
      const rect = hoverTargetRef.current.getBoundingClientRect();
      const isTouchInside =
        touch.clientX >= rect.left &&
        touch.clientX <= rect.right &&
        touch.clientY >= rect.top &&
        touch.clientY <= rect.bottom;

      if (isTouchInside) {
        setTouchLocked(true);
        setInteractedIndex(indexRef.current);
      }
    }
  };

  const handleTouchEnd = () => {
    if (touchLockedRef.current && interactedIndex === indexRef.current) {
      setCursorIndex(indexRef.current);
      setTouchJustReleased(true);
      setTimeout(() => {
        setTouchJustReleased(false);
        setInteractedIndex(null);
      }, 400);
    }
    setTouchLocked(false);
    setTimeout(() => setIsTouchActive(false), 200);
  };

  // Register mouse/touch listeners (scroll is now handled by context)
  useEffect(() => {
    if (isModal) return;
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("touchstart", handleTouchStart, { passive: true });
    window.addEventListener("touchend", handleTouchEnd);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchend", handleTouchEnd);
    };
  }, [isModal]);

  // ============================================================================
  // HOVER INTERACTION: Set/clear interaction lock
  // ============================================================================
  useEffect(() => {
    if (isModal || index === null) return;
    if (touchLocked || touchJustReleased) return;

    if (isInside && cursorIndex !== index) {
      setInteractedIndex(index);
      setTimeout(() => setInteractedIndex(null), 400);
    }

    if (!isInside && cursorIndex === index && interactedIndex === index) {
      setInteractedIndex(null);
    }
  }, [isInside, index, cursorIndex, interactedIndex, touchLocked, touchJustReleased, isModal]);

  // ============================================================================
  // HELPERS
  // ============================================================================
  function daysBetween(timestamp1, timestamp2 = null) {
    const date1 = new Date(timestamp1);
    const date2 = timestamp2 ? new Date(timestamp2) : new Date();
    return Math.floor((date2 - date1) / (1000 * 60 * 60 * 24));
  }

  function formatTimestamp(isoTimestamp, precision) {
    const date = new Date(isoTimestamp);
    date.setDate(date.getDate() + 1);
    const options =
      precision === "day"
        ? { year: "numeric", month: "long", day: "2-digit" }
        : { year: "numeric", month: "2-digit", day: "2-digit" };
    return date.toLocaleString(undefined, options);
  }

  useEffect(() => {
    if (!message) return;
    setTimeText(humanIsoAge(message.createdAt));
    const timer = setInterval(() => setTimeText(humanIsoAge(message.createdAt)), 1000);
    return () => clearInterval(timer);
  }, [message]);

  // ============================================================================
  // RENDER
  // ============================================================================
  const userID = user?.id || auth.user?.id;
  const firstReadDays = daysBetween(message?.firstReadAt);
  const lastReadDays = daysBetween(message?.lastReadAt);
  const tooltipText =
    `First read ${firstReadDays} days ago.` +
    (firstReadDays !== lastReadDays ? ` Last read ${lastReadDays} days ago.` : "");

  return (
    <InView as="div" onChange={(inView) => handleInViewChange(inView)}>
      <div ref={localTargetRef}>
        {show && (
          <div style={{ paddingBottom: "6px" }}>
            <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "4px" }}>
              {message?.at && (
                <>
                  <span>{formatTimestamp(message.at, "day")}</span>
                  <span style={{ color: "#757575", fontSize: "0.9em", fontStyle: "italic" }}>
                    ({formatTemporalOffset(message.at)})
                  </span>
                </>
              )}

              <Tooltip title={tooltipText} arrow open={open} onClose={() => setOpen(false)}>
                <InfoIcon
                  style={{ color: "#757575", cursor: "default", fontSize: "16px" }}
                  onTouchStart={() => setOpen(true)}
                  onTouchEnd={() => setOpen(false)}
                  onMouseEnter={() => setOpen(true)}
                  onMouseLeave={() => setOpen(false)}
                />
              </Tooltip>

              {message?.at && subscriberThing && (
                ["Copy", "Goto now", "Reminder"]
                  .filter((chipText) => {
                    if (chipText === "Reminder" && message?.at) {
                      const eventDate = new Date(message.at);
                      const today = new Date();
                      today.setHours(0, 0, 0, 0);
                      eventDate.setHours(0, 0, 0, 0);
                      const daysUntilEvent = Math.ceil((eventDate - today) / (1000 * 60 * 60 * 24));
                      return daysUntilEvent > 1;
                    }
                    return true;
                  })
                  .map((chipText) => (
                    <ChipButton
                      key={chipText}
                      uuid={subscriberThing?.uuid}
                      agentInput={{ text: chipText }}
                      token={subscriberToken}
                      message={message}
                    />
                  ))
              )}

              <ChipTextTransformer />
            </div>
          </div>
        )}
      </div>
    </InView>
  );
}
