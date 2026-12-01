// Touch interaction version - Tap to navigate, Long press for ThingBug

import React, {
  useCallback,
  useState,
  useEffect,
  useRef,
  useLayoutEffect,
} from "react";
import ExpanderCollapser from "components/ExpanderCollapser";

import TimeBug from "components/TimeBug";
import ThingBug from "components/ThingBug";

import { useThing } from "./../util/ThingContext";
import { useSubscriber } from "./../util/SubscriberContext";

import Inside from "components/Inside";
import IsInsideWrapper from "components/IsInsideWrapper";

import { InView } from "react-intersection-observer";

import { zuluTime, humanIsoAge } from "stack-js/src/util/time";

import { scoreThing } from "stack-js/src/util/text";

import { extractUrl } from "stack-js/src/util/text";

import { extractUrls } from "stack-js/src/util/text";

import { readToken } from "stack-js/src/util/token";

import { useAuth } from "./../util/auth.js";

import { Typography, Grid } from "@mui/material";

import { red } from "@mui/material/colors";

import Message from "components/Message";
import MessageBug from "components/MessageBug";

import ChipButton from "components/ChipButton";
import ChipTextTransformer from "components/ChipTextTransformer";

import Link from "next/link";

import { lens, useLens } from "./../util/LensContext";
import { useToken } from "./../util/TokenContext";
import { useMessages } from "./../util/MessagesContext";

import { usePressInteraction } from "./../util/usePressInteraction";
import { useSwipeInteraction } from "./../util/useSwipeInteraction";

export default function MessageCard(props) {
  var {
    mustShow,
    user,
    message,
    onVisible,
    isVisible,
    onThingReport,
    signal,
    token,
  } = props;

  const showMessageBug = props.isMessageBugOpen;

  // Add after existing useState declarations
  //const [isAlertUnpacked, setIsAlertUnpacked] = useState(false);
  //const [unpackedAlerts, setUnpackedAlerts] = useState([]);

  // VISUAL DEBUG FLAG - Set to false to hide diagnostic info
  const visualDebug = false;

  // Add this ref near the top of MessageCard (around line 83)
  const messageContentRef = useRef(null);

  // Core state
  const [uuid, setUuid] = useState();
  const [isLoadingThing, setIsLoadingThing] = useState(false);
  const [fetchStatus, setFetchStatus] = useState("not-started");
  const [t, setT] = useState();
  const [thingSubject, setThingSubject] = useState(null);

  // Refs for race condition management
  const abortControllerRef = useRef(null);
  const requestIdRef = useRef(0);
  const lastFetchTimeRef = useRef(0);

  // Touch interaction state
  //  const [pressTimer, setPressTimer] = useState(null);
  //  const [isPressing, setIsPressing] = useState(false);
  //  const [pressProgress, setPressProgress] = useState(0);
  //  const touchStartPos = useRef({ x: 0, y: 0 });

  // Context and hooks
  const { getThingBySubject } = useThing();
  const { lens, count } = useLens();
  const auth = useAuth();

  // UI state
  const [score, setScore] = useState();
  const [eventDay, setEventDay] = useState();
  const [topMessage, setTopMessage] = useState(message);
  const [messageIndex, setMessageIndex] = useState(0);
  const [timeText, setTimeText] = useState();
  const [isTimeBugVisible, setIsTimeBugVisible] = useState(false);

  const [eventDetailsHeight, setEventDetailsHeight] = useState(0); // Add this

  // Use the prop instead:
  const showThingBug = props.isThingBugOpen;

  const [url, setUrl] = useState();
  const [urls, setUrls] = useState([]);
  const [hasNeedle, setHasNeedle] = useState();
  const [show, setShow] = useState(true);
  const [reallyMustShow, setReallyMustShow] = useState();

  const userID = user === undefined ? auth.user.id : user.id;
  const filterText = lens?.text || "";

  const messageScrollLockRef = useRef(null);

  const lockMessagePosition = () => {
    if (!messageContentRef.current) return;

    const rect = messageContentRef.current.getBoundingClientRect();
    messageScrollLockRef.current = {
      top: rect.top,
      scrollY: window.scrollY,
    };
  };

  const adjustScrollToKeepMessageFixed = () => {
    if (!messageScrollLockRef.current || !messageContentRef.current) return;

    const rect = messageContentRef.current.getBoundingClientRect();
    const currentTop = rect.top;
    const expectedTop = messageScrollLockRef.current.top;
    const diff = currentTop - expectedTop;

    if (Math.abs(diff) > 1) {
      window.scrollBy(0, diff);
    }
  };
  /*
useEffect(() => {
  if (isTimeBugVisible) {
    requestAnimationFrame(adjustScrollToKeepMessageFixed);
  }
}, [isTimeBugVisible, eventDetailsHeight]);
*/

  // Lock position when TimeBug appears/disappears
  useEffect(() => {
    lockMessagePosition();
    requestAnimationFrame(adjustScrollToKeepMessageFixed);
  }, [isTimeBugVisible]);

  // Lock position when ThingBug appears/disappears
  useEffect(() => {
    lockMessagePosition();
    requestAnimationFrame(adjustScrollToKeepMessageFixed);
  }, [showThingBug]);

  // Lock position when MessageBug appears/disappears
  useEffect(() => {
    lockMessagePosition();
    requestAnimationFrame(adjustScrollToKeepMessageFixed);
  }, [showMessageBug]);

  // Lock position when eventDetails height changes
  useEffect(() => {
    if (isTimeBugVisible && eventDetailsHeight > 0) {
      lockMessagePosition();
      requestAnimationFrame(adjustScrollToKeepMessageFixed);
    }
  }, [eventDetailsHeight]);

  const derphandleToggleAlertPack = (e) => {
    e.stopPropagation(); // Prevent triggering MessageBug/ThingBug

    if (isAlertUnpacked) {
      // Repack: collapse back to single message and scroll to it
      setIsAlertUnpacked(false);
      setUnpackedAlerts([]);

      // Scroll the main message back into view
      setTimeout(() => {
        if (messageContentRef.current) {
          messageContentRef.current.scrollIntoView({
            behavior: "smooth",
            block: "center",
          });
        }
      }, 0);
    } else {
      // Unpack: expand to show all history
      const history = message._alertHistory || [];
      setUnpackedAlerts(history);
      setIsAlertUnpacked(true);
    }
  };

  function getDayFromZuluTimestamp(zuluTimeString) {
    const dateString = zuluTimeString.split("T")[0];
    const date = new Date(dateString + "T00:00:00Z");
    const dayOfWeek = date.getUTCDay();
    const daysOfWeek = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
    const dayOfWeekName = daysOfWeek[dayOfWeek];
    if (dayOfWeekName == null) {
      return "XXX";
    }
    return dayOfWeekName;
  }

  const handleShortPress = () => {
    // Toggle MessageBug - close if open, open if closed
    if (showMessageBug) {
      props.onMessageBugClose();
    } else {
      props.onMessageBugReport({ messageKey: props.message._stableKey });
    }
  };

  const handleLongPress = () => {
    if (showThingBug) {
      props.onThingBugClose();
    } else {
      props.onThingReport({ messageKey: props.message._stableKey });
    }
  };

  const pressInteraction = usePressInteraction({
    onShortPress: () => {
      lockMessagePosition();
      // Toggle MessageBug - close if open, open if closed
      if (showMessageBug) {
        props.onMessageBugClose();
      } else {
        props.onMessageBugReport({ messageKey: props.message._stableKey });
      }
    },
    onLongPress: () => {
      lockMessagePosition();
      if (showThingBug) {
        props.onThingBugClose();
      } else {
        props.onThingReport({ messageKey: props.message._stableKey });
      }
    },
    longPressDuration: 500,
  });

  const swipeInteraction = useSwipeInteraction({
    onSwipeLeft: () => {
      if (!uuid) return;
      console.log("Watch:", uuid);
      // Update subscriberThing API call here
    },
    onSwipeRight: () => {
      if (!uuid) return;
      console.log("Remove watch:", uuid);
      // Update subscriberThing API call here
    },
    threshold: 80,
  });

  function handleThingReport(arr) {
    setReallyMustShow(arr?.isInside);
  }

  const handleInViewMessage = useCallback(
    async (inView, entry) => {
      console.log(
        "╔════════════════════════════════════════════════════════════╗"
      );
      console.log(
        "║ handleInViewMessage CALLED                                 ║"
      );
      console.log(
        "╚════════════════════════════════════════════════════════════╝"
      );
      console.log("  inView:", inView);
      console.log("  uuid:", uuid);
      console.log("  isLoadingThing:", isLoadingThing);
      console.log("  fetchStatus:", fetchStatus);
      console.log("  message.subject:", message?.subject?.substring(0, 50));
      console.log("  message.at:", message?.at);

      if (!inView) return;
      if (uuid) {
        console.log("  → EARLY RETURN: uuid already set");
        return;
      }

      if (isLoadingThing) {
        console.log("  → EARLY RETURN: already loading");
        return;
      }

      // Rate limiting
      const now = Date.now();
      const timeSinceLastFetch = now - lastFetchTimeRef.current;
      if (timeSinceLastFetch < 50) {
        const delay = 50 - timeSinceLastFetch;
        console.log(`  → RATE LIMIT: Waiting ${delay}ms before fetch`);
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
      lastFetchTimeRef.current = Date.now();

      // Cancel any in-flight request
      if (abortControllerRef.current) {
        console.log("  → ABORTING previous request");
        abortControllerRef.current.abort();
      }

      // Create new abort controller
      const abortController = new AbortController();
      abortControllerRef.current = abortController;

      // Track request ID
      requestIdRef.current += 1;
      const thisRequestId = requestIdRef.current;

      const currentSubject = message?.subject;
      const currentAt = message?.at;

      console.log(
        `  → FETCHING for subject (request #${thisRequestId}):`,
        currentSubject?.substring(0, 50)
      );

      setIsLoadingThing(true);
      setFetchStatus("loading");

      try {
        const thing = await getThingBySubject(
          currentSubject,
          token,
          abortController.signal,
          ["dateline"]
        );

        if (abortController.signal.aborted) {
          console.log(
            `  → REQUEST #${thisRequestId} WAS ABORTED, ignoring result`
          );
          setFetchStatus("cancelled-aborted");
          return;
        }

        if (thisRequestId !== requestIdRef.current) {
          console.log(
            `  → REQUEST #${thisRequestId} is STALE (current: ${requestIdRef.current}), ignoring result`
          );
          setFetchStatus("cancelled-stale");
          return;
        }

        setT(thing);

        console.log(
          `  → GOT RESULT for request #${thisRequestId}:`,
          thing?.thing?.subject?.substring(0, 50)
        );

        const subjectMatch = message?.subject === currentSubject;
        const atMatch = message?.at === currentAt;

        if (subjectMatch && atMatch && thing?.thing?.uuid) {
          setUuid(thing?.thing?.uuid);
          setThingSubject(thing.thing.subject);
          setFetchStatus("success");
        } else if (subjectMatch && atMatch && message?.thingData?.uuid) {
          setUuid(message?.thingData?.uuid);
          setThingSubject(message?.thingData?.subject);
        } else {
          console.log(
            `  → REQUEST #${thisRequestId} MISMATCH - not setting UUID`
          );
          setFetchStatus("no-match");
        }
      } catch (error) {
        if (
          error.name === "AbortError" ||
          error.name === "CanceledError" ||
          error.code === "ERR_CANCELED"
        ) {
          console.log(`  → Request #${thisRequestId} aborted`);
          setFetchStatus("cancelled");
          return;
        }
        console.error(
          `MessageCard: Error in request #${thisRequestId}:`,
          error
        );
        setFetchStatus("error");
      } finally {
        setIsLoadingThing(false);
      }
    },
    [
      message?.subject,
      message?.at,
      uuid,
      isLoadingThing,
      fetchStatus,
      token,
      getThingBySubject,
    ]
  );

  const containsNeedle = (inputHaystack, needle) => {
    if (inputHaystack == null) {
      return;
    }
    const tokens = needle
      .toLowerCase()
      .split(" ")
      .map((token) => token.trim())
      .filter(Boolean);

    const haystack = inputHaystack.toLowerCase();

    let positiveFound = false,
      negativeFound = false;

    for (const token of tokens) {
      if (token == null) {
        continue;
      }
      if (token === "") {
        continue;
      }

      if (token.startsWith("+") && haystack.includes(token.slice(1))) {
        positiveFound = true;
      }
      if (token.startsWith("-") && haystack.includes(token.slice(1))) {
        negativeFound = true;
      }
    }

    return positiveFound && negativeFound
      ? 0
      : positiveFound
      ? 1
      : negativeFound
      ? -1
      : 0;
  };

  // Reset when message changes
  useEffect(() => {
    console.log("════════════════════════════════════════════════════════════");
    console.log("MessageCard: MESSAGE CHANGED - Resetting UUID");
    console.log("  New subject:", message?.subject?.substring(0, 50));
    console.log("  New at:", message?.at);
    console.log("  Old UUID:", uuid);
    console.log("════════════════════════════════════════════════════════════");

    setUuid(null);
    setFetchStatus("not-started");
  }, [message?.subject, message?.at]);

  // Cleanup: abort any in-flight requests when message changes or component unmounts
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        console.log("MessageCard: CLEANUP - Aborting in-flight request");
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
      setIsLoadingThing(false);
    };
  }, [message?.subject, message?.at]);

  useEffect(() => {
    if (message?.eventAt == null) {
      return;
    }
    const d = getDayFromZuluTimestamp(message?.eventAt);
    setEventDay(d);
  }, [message?.eventAt]);

  useEffect(() => {
    if (message === undefined) {
      return;
    }

    if (message?.subject) {
      const u = extractUrl(message?.subject);
      const us = extractUrls(message?.subject);
      setUrls(us);

      if (u === false) {
        if (message?.key == null) {
          return;
        }
        const tokenObj = readToken(props?.token);
        const id = tokenObj.id;
        const prefix = "-snapshot-transducers-";
        let periodText = "-1d";
        setUrl(
          "https://stackr.ca/history/" +
            id +
            "" +
            prefix +
            message.key.toLowerCase() +
            periodText
        );
        return;
      }

      if (u.endsWith(".ics")) {
        setUrl(undefined);
        return;
      }

      if (u.startsWith("https://tockify.com/api/feeds/ics")) {
        if (u === "https://tockify.com/api/feeds/ics/guiltandcompany") {
          setUrl("https://www.guiltandcompany.com/");
          return;
        }
        setUrl(undefined);
        return;
      }

      setUrl(u);
    }
  }, [message]);

  useEffect(() => {
    setTimeText(humanIsoAge(message.createdAt));
    const timer2 = setInterval(() => {
      if (message === undefined || message === null) {
        return;
      }
      setTimeText(humanIsoAge(message.createdAt));
    }, 1000);
    return () => clearTimeout(timer2);
  }, [message]);

  useEffect(() => {
    if (message == null) {
      return;
    }
    if (filterText == null) {
      return;
    }
    const s = scoreThing({ subject: message.subject, uuid: null }, filterText);
    setScore(s);
  }, [message, filterText]);

  const eventDetailsRef = useRef(null);

  useLayoutEffect(() => {
    if (isTimeBugVisible && eventDetailsRef.current) {
      const height = eventDetailsRef.current.offsetHeight;
      console.log("Measured event details height:", height);
      setEventDetailsHeight(height);
    } else if (!isTimeBugVisible) {
      setEventDetailsHeight(0);
    }
  }, [isTimeBugVisible]);

  useEffect(() => {
    const lowerFilterText = filterText?.toLowerCase();
    const lowerSubject = message?.subject?.toLowerCase();
    const lowerAt = message?.at?.toLowerCase();
    const lowerEventAt = message?.eventAt?.toLowerCase();

    const h = containsNeedle(message?.subject, filterText);

    let s =
      score > 0 ||
      mustShow ||
      lowerFilterText == null ||
      lowerFilterText === "" ||
      lowerSubject?.includes(lowerFilterText) ||
      lowerAt?.includes(lowerFilterText) ||
      lowerEventAt?.includes(lowerFilterText);

    if (h === 1) {
      s = true;
    }
    if (h === -1) {
      s = false;
    }

    setHasNeedle(h);
    setShow(s);
  }, [filterText, message?.subject, message?.at]);

  const isMessageOwner =
    message && message.from === userID && auth.user.id === userID
      ? true
      : false;

  let style = {};

  if (isMessageOwner) {
    style = {
      background: "#f0c135",
      borderRadius: "10px",
      color: "#000000",
      marginBottom: "20px",
    };
  }
  if (message && message.broadcast === "room") {
    style = { color: "blue" };
  }

  if (!show) {
    return <></>;
  }

  // Helper function for status background color
  const getStatusBgColor = () => {
    switch (fetchStatus) {
      case "not-started":
        return "#ddd";
      case "loading":
        return "#add8e6";
      case "cancelled":
        return "#ffeb3b";
      case "no-match":
        return "#ff9800";
      case "success":
        return "#90ee90";
      case "error":
        return "#f44336";
      default:
        return "#ddd";
    }
  };

  const getStatusTextColor = () => {
    return fetchStatus === "error" ? "white" : "black";
  };

  const getBorderColor = () => {
    if (!visualDebug) return "transparent";
    if (uuid) return "green";
    if (isLoadingThing) return "blue";
    return "orange";
  };

  const shouldShowSubject =
    fetchStatus === "error" || fetchStatus === "no-match";

  return (
    <>
      <InView
        as="div"
        onChange={(inView, entry) => handleInViewMessage(inView, entry)}
        threshold={0.1}
        triggerOnce={true}
      >
        <IsInsideWrapper onThingReport={handleThingReport}>
          <div
            style={{
              padding: visualDebug ? "10px" : "0px",
              margin: "5px 0 0 0",
              border: `2px solid ${getBorderColor()}`,
              background: visualDebug ? "#f9f9f9" : "transparent",
              opacity: isLoadingThing ? 0.6 : 1,
              transition: "opacity 0.3s ease",
            }}
          >
            {/* Fetch Status Indicator */}
            {/*        <pre>{JSON.stringify(message, null,2)}</pre>
             */}

            {visualDebug && (
              <>
                <div
                  style={{
                    fontSize: "10px",
                    fontFamily: "monospace",
                    marginBottom: "5px",
                    padding: "2px 5px",
                    background: getStatusBgColor(),
                    borderRadius: "3px",
                    color: getStatusTextColor(),
                  }}
                >
                  <strong>Status:</strong> {fetchStatus.toUpperCase()}
                  {fetchStatus === "no-match" ? " (no UUID found)" : ""}
                  {fetchStatus === "cancelled" ? " (aborted)" : ""}
                  {fetchStatus === "error" ? " (fetch failed)" : ""}
                </div>

                {/* Show subject when fetch fails or no match */}
                {shouldShowSubject && (
                  <div
                    style={{
                      fontSize: "10px",
                      fontFamily: "monospace",
                      marginBottom: "5px",
                      padding: "2px 5px",
                      background: "#ffe0e0",
                      borderRadius: "3px",
                      wordBreak: "break-word",
                    }}
                  >
                    <strong>Subject:</strong> {message?.subject}
                  </div>
                )}

                {isLoadingThing && (
                  <div
                    style={{
                      fontSize: "11px",
                      fontFamily: "monospace",
                      marginBottom: "5px",
                      color: "blue",
                      fontWeight: "bold",
                    }}
                  >
                    ⏳ LOADING THING...
                  </div>
                )}

                <div
                  style={{
                    fontSize: "11px",
                    fontFamily: "monospace",
                    marginBottom: "5px",
                  }}
                >
                  <strong>UUID:</strong> {uuid || "NOT SET"}
                </div>
                <div
                  style={{
                    fontSize: "11px",
                    fontFamily: "monospace",
                    marginBottom: "5px",
                  }}
                >
                  <strong>Subject:</strong> {message?.subject?.substring(0, 60)}
                  ...
                </div>
                <div
                  style={{
                    fontSize: "11px",
                    fontFamily: "monospace",
                    marginBottom: "10px",
                  }}
                >
                  <strong>At:</strong> {message?.at}
                </div>
              </>
            )}

            {isTimeBugVisible && (
              <Grid item xs={12} ref={eventDetailsRef}>
                <Typography
                  variant="body2"
                  color="textSecondary"
                  style={{
                    //marginTop: 0,
                    //marginTop: "2px",
                    marginTop: "-16px",
                    //    marginTop: `-${eventDetailsHeight}px`,
                    transition: "margin-top 0.2s ease",
                    fontSize: "0.75em",
                    padding: "0px 6px 0px 6px",
                    textAlign: "center",
                  }}
                >
                  {eventDay} {message?.eventAt}
                  {score > 0 && <span> {score}</span>}
                  {message?.items && message.items.length > 0 && (
                    <span> {message.items.length}</span>
                  )}
                  {message?.canonical && (
                    <span>
                      {" "}
                      {message.canonical ? "canonical" : "duplicate"}
                    </span>
                  )}
                  {message?.items &&
                    message.items.length > 0 &&
                    message.items[0].subject !== message.subject && (
                      <>
                        {Array.from(
                          { length: message.items.length + 1 },
                          (_, index) => (
                            <span
                              key={index}
                              onClick={() => {
                                if (index === 0) {
                                  setTopMessage(message);
                                  setMessageIndex(index);
                                } else {
                                  setTopMessage(message.items[index - 1]);
                                  setMessageIndex(index);
                                }
                              }}
                              style={{
                                cursor: "pointer",
                                margin: "0 2px",
                                fontSize: "12px",
                              }}
                            >
                              {index === messageIndex ? "⚫" : "⚪"}
                            </span>
                          )
                        )}
                      </>
                    )}
                </Typography>
              </Grid>
            )}

            <div
              ref={messageContentRef}
              style={{
                textDecoration: "none",
                display: "block",
                position: "relative",
                cursor: "pointer",
                // Visual feedback during long press
                //      background: isPressing
                //        ? `linear-gradient(to right, rgba(240, 193, 53, 0.2) ${pressProgress}%, transparent ${pressProgress}%)`
                //        : 'transparent',
                //          background: pressInteraction.getBackgroundStyle(),
                //           transition: isPressing ? 'none' : 'background 0.2s ease',
                background: pressInteraction.getBackgroundStyle(),
                transition: pressInteraction.isPressing
                  ? "none"
                  : "background 0.2s ease",
                userSelect: "none",
                WebkitUserSelect: "none",
                WebkitTouchCallout: "none",
              }}
              {...pressInteraction.handlers}
            >
              {/*<pre>{JSON.stringify(topMessage, null, 2)}</pre>*/}

              <Message
                message={topMessage}
                score={score}
                url={url}
                hasAlertHistory={
                  !!message._alertHistory && message._alertHistory.length > 1
                }
                isAlertUnpacked={props.isAlertUnpacked}
                isUnpackedAlert={props.isUnpackedAlert}
                alertGroupKey={props.alertGroupKey}
                onToggleAlertPack={props.onToggleAlertPack}
              />
            </div>

            {/*
{uuid}
{showThingBug ? "sss" : "Xxx"}
*/}
            {showThingBug && uuid && (
              <>
                <ThingBug
                  url={url}
                  alertType="event"
                  uuid={uuid}
                  collection={"event"}
                  onClose={props.onThingBugClose}
                  message={message}
                />
              </>
            )}

            {showMessageBug && (
              <>
                <MessageBug
                  message={message}
                  url={url}
                  uuid={uuid}
                  collection="event"
                  onClose={props.onMessageBugClose}
                />
              </>
            )}
          </div>
        </IsInsideWrapper>
      </InView>
      <InView as="div" onChange={(inView, entry) => {}}>
        <div>
          {true && (
            <TimeBug
              uuid={uuid}
              collection={"event"}
              mustShow={mustShow || reallyMustShow}
              isVisible={isVisible}
              message={topMessage}
              token={props?.token}
              signal={signal}
              onVisibilityChange={setIsTimeBugVisible}
              messageRef={messageContentRef}
            />
          )}
        </div>
      </InView>
    </>
  );
}
