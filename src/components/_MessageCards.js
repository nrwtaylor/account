import React, { useEffect, useState, useMemo, useRef } from "react";
import MessageCard from "./MessageCard.js";
import SnapshotImage from "./SnapshotImage";
import { sortByISOAt } from "stack-js/src/util/array";

import VisibilityWrapper from "./VisibilityWrapper";
import ExpanderCollapser from "./ExpanderCollapser";
import HeightWrapper from "./VisibilityWrapper";

import { lens, useLens } from "./../util/LensContext";

import ThingCard from "./ThingCard.js";

import TimeBug from "./TimeBug.js";
import Excuse from "./Excuse.js";

import NowBug from "./NowBug.js";
import HideShowBug from "./HideShowBug.js";

import GetMoreBug from "./GetMoreBug.js";
import GetLessBug from "./GetLessBug.js";

import TemporalMarker from "./TemporalMarker.js";

import { useMessages, MessagesProvider } from "./../util/MessagesContext";

import { zuluTime, humanIsoAge } from "stack-js/src/util/time";
import { stripHtml } from "stack-js/src/util/html.js";

import { conditionMessage } from "stack-js/src/util/text.js";
import { hydrateDateline } from "stack-js/src/util/events.js";
import { sanitizeDateline } from "stack-js/src/util/dateline.js";

const debug_console = true;

// ============================================================================
// KEY GENERATION UTILITIES
// ============================================================================

// Add helper at top of MessageCards.js

/**
 * Generate a stable hash from a string
 */
function hashString(str) {
  if (!str) return "0";

  let hash = 5381;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) + hash + str.charCodeAt(i);
  }

  return (hash >>> 0).toString(36);
}

/**
 * Generate a stable, unique key for a message
 * Priority: uuid > at+subject hash > fallback index
 *
 * Key insight: Use timestamp (message.at) as PRIMARY uniqueness factor,
 * not subject, since subjects can repeat but timestamps are unique per message.
 */
function generateMessageKey(message, fallbackIndex = 0) {
  if (!message) return `msg-fallback-${fallbackIndex}`;

  // Use UUID if available (most stable)
  if (message.uuid) return `msg-uuid-${message.uuid}`;

  // Use 'at' timestamp as primary key component (most unique)
  if (message.at) {
    // Combine timestamp with subject hash for extra uniqueness
    const subjectHash = message.subject
      ? hashString(message.subject.substring(0, 100))
      : "no-subject";
    return `msg-at-${message.at}-${subjectHash}`;
  }

  // Fallback to createdAt
  if (message.createdAt) {
    const subjectHash = message.subject
      ? hashString(message.subject.substring(0, 100))
      : "no-subject";
    return `msg-created-${message.createdAt}-${subjectHash}`;
  }

  // Last resort: use index
  return `msg-fallback-${fallbackIndex}`;
}

// ============================================================================
// UTILITY FUNCTIONS (from original code)
// ============================================================================

function removeLastTokensIfUrls(subject) {
  if (subject == null) return;

  const tokens = subject.trim().split(/\s+/);

  while (tokens.length > 0) {
    const lastToken = tokens[tokens.length - 1];
    if (lastToken.startsWith("http://") || lastToken.startsWith("https://")) {
      tokens.pop();
    } else {
      break;
    }
  }

  return tokens.join(" ");
}

function extractSubjectAndDomain(inputString) {
  if (inputString == null) {
    return { subject: null, domain: null };
  }

  const regex = /(https?:\/\/[^\s]+)/;
  const match = inputString.match(regex);

  if (match) {
    const url = match[0];
    const urlIndex = match.index;
    const subject = inputString.slice(0, urlIndex).trim();
    const domain = url;
    return { subject, domain };
  } else {
    return { subject: inputString.trim(), domain: null };
  }
}

function getDomain(uri) {
  try {
    const url = new URL(uri);
    return url.hostname;
  } catch (error) {
    console.error("Invalid URI:", error);
    return null;
  }
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

const MessageCards = (props) => {
  const {
    name,
    sortBy,
    hideFirst,
    signal,
    token,
    hasMoreThanOne,
    userSubscription,
    agentInput,
    liveDataInterval,
    customerData,
    product,
    nearFutureOnly,
    showNextFuture,
    showLastPrior,
    debugMode,
  } = props;

  const [openThingBugKey, setOpenThingBugKey] = useState(null);
  const [openMessageBugKey, setOpenMessageBugKey] = useState(null);

  const [unpackedAlertGroups, setUnpackedAlertGroups] = useState(new Set());

  // State management
  const [sortedMessages, setSortedMessages] = useState();
  const [processedMessages, setProcessedMessages] = useState();
  const [priorMessages, setPriorMessages] = useState();
  const [currentMessages, setCurrentMessages] = useState();

  const [hidePast, setHidePast] = useState(agentInput?.hidePast);
  const [hideFuture, setHideFuture] = useState(false);

  const messagesContext = useMessages(signal?.id, signal);
  const collatedSnapshot = messagesContext.collatedSnapshot;
  const signalId = useMemo(() => signal?.id, [signal?.id]);

  useEffect(() => {
    console.log("MessageCards collatedSnapshot", collatedSnapshot);
  }, [collatedSnapshot]);

  const rawMessages = collatedSnapshot?.events;

  console.log("MessageCards context shape", {
    hasCollated: !!messagesContext.collatedSnapshot,
    collatedCount: messagesContext.collatedSnapshot?.events?.length,
    hasSnapshot: !!messagesContext.snapshot,
    hasThingReport: !!messagesContext.thingReport,
  });

  const { loadingPrior, loadingMore } = messagesContext;

  const { lens, count: lensCount } = useLens();
  const [index, setIndex] = useState();
  const [count, setCount] = useState(0);
  const [status, setStatus] = useState();
  const [showPrior, setShowPrior] = useState(false);
  const [runtime, setRuntime] = useState();
  const [runtimes, setRuntimes] = useState([]);

  const hideFirstMessage = hideFirst === undefined ? false : hideFirst;

  useEffect(() => {
    console.log("MessageCards debug rawMessages", rawMessages);
  }, [rawMessages]);

  useEffect(() => {
    console.log("MessageCards debug currentMessages", currentMessages);
  }, [currentMessages]);

  useEffect(() => {
    console.log("MessageCards debug priorMessages", priorMessages);
  }, [priorMessages]);

  useEffect(() => {
    console.log(
      "MessageCards pipeline: rawMessages",
      rawMessages?.length,
      rawMessages?.[0]
    );
  }, [rawMessages]);

  useEffect(() => {
    if (props?.showPrior == null) return;
    setShowPrior(props?.showPrior);
  }, [props?.showPrior]);

  const handleToggleAlertPack = (alertGroupKey, isUnpacking) => {
    setUnpackedAlertGroups((prev) => {
      const newSet = new Set(prev);
      if (isUnpacking) {
        newSet.delete(alertGroupKey); // Repack
      } else {
        newSet.add(alertGroupKey); // Unpack
      }
      return newSet;
    });
  };

  function shouldInsertTemporalMarker(prevMsg, currentMsg) {
    if (!agentInput?.showTemporalMarker) {
      return false;
    }
    if (!prevMsg || !currentMsg) return null;

    const prevSanitized = sanitizeDateline(prevMsg.at);
    const currentSanitized = sanitizeDateline(currentMsg.at);

    const prevDate = new Date(prevSanitized);
    const currentDate = new Date(currentSanitized);

    if (isNaN(prevDate.getTime()) || isNaN(currentDate.getTime())) return null;

    const now = new Date();
    const prevDaysDiff = Math.abs((prevDate - now) / (1000 * 60 * 60 * 24));
    const currentDaysDiff = Math.abs(
      (currentDate - now) / (1000 * 60 * 60 * 24)
    );
    const currentYearsDiff = Math.abs(
      currentDate.getFullYear() - now.getFullYear()
    );

    // Within 7 days: Show marker on every day change
    if (currentDaysDiff <= 7) {
      const prevDay = prevDate.toLocaleDateString();
      const currentDay = currentDate.toLocaleDateString();
      if (prevDay !== currentDay) {
        return currentMsg.at;
      }
    }
    // 7-30 days: Show marker only on Sundays
    else if (currentDaysDiff <= 30) {
      /*
    const currentDayOfWeek = currentDate.getDay(); // 0 = Sunday
    const prevDay = prevDate.toLocaleDateString();
    const currentDay = currentDate.toLocaleDateString();
    
    if (currentDayOfWeek === 0 && prevDay !== currentDay) {
      return currentMsg.at;
    }
*/

      const prevDay = prevDate.toLocaleDateString();
      const currentDay = currentDate.toLocaleDateString();

      if (prevDay !== currentDay) {
        // <-- Every day change
        return currentMsg.at;
      }
    }
    // 30 days - 1 year: Show marker on month change
    else if (currentYearsDiff < 1) {
      const prevMonth = prevDate.getMonth();
      const currentMonth = currentDate.getMonth();
      const prevYear = prevDate.getFullYear();
      const currentYear = currentDate.getFullYear();

      if (prevMonth !== currentMonth || prevYear !== currentYear) {
        // Check if this is the FIRST month marker (prev was in daily/weekly range)
        if (prevDaysDiff <= 30) {
          // First month marker - return 1st of month (will show "March 1, 2026")
          const firstOfMonth = new Date(
            currentDate.getFullYear(),
            currentDate.getMonth(),
            1
          );
          return firstOfMonth.toISOString();
        } else {
          // Subsequent month markers - return 15th (will show "April 2026" without day)
          const midMonth = new Date(
            currentDate.getFullYear(),
            currentDate.getMonth(),
            15
          );
          return midMonth.toISOString();
        }
      }
    }
    // Beyond 1 year: Show marker on year change only
    else {
      const prevYear = prevDate.getFullYear();
      const currentYear = currentDate.getFullYear();

      if (prevYear !== currentYear) {
        return currentMsg.at;
      }
    }

    return null;
  }

  // Handler for HideShowBug toggle
  const handleHideShowToggle = (direction, isHidden) => {
    console.log(`${direction} messages ${isHidden ? "hidden" : "shown"}`);
    if (direction === "past") {
      setHidePast(isHidden);
    } else if (direction === "future") {
      setHideFuture(isHidden);
    }
  };

  function handleThingReport(t) {
    console.log("MessageCards t", t);
    setOpenThingBugKey(t.messageKey);
  }

  function handleMessageBugReport(t) {
    console.log("MessageCards MessageBug", t);
    setOpenMessageBugKey(t.messageKey);
  }

  const getTransitionIndex = (sortedMessages) => {
    const currentTime = Date.now();

    for (let i = 0; i < sortedMessages.length; i++) {
      const messageTime = new Date(sortedMessages[i].at);
      console.log("MessageCards messageTime", messageTime);

      if (messageTime >= currentTime) {
        return i;
      }
    }

    return sortedMessages.length;
  };

  function stopwatch(text) {
    console.log("MessageCards stopwatch text", text);
    setRuntimes((prev) => [...prev, { event: text, eventAt: zuluTime() }]);
  }

  // ============================================================================
  // MESSAGE PROCESSING EFFECT
  // ============================================================================

  useEffect(() => {
    console.log("MessageCards: PROCESSING PIPELINE TRIGGERED");
    console.log("MessageCards: rawMessages length:", rawMessages?.length);

    console.log("MessageCards: rawMessages", rawMessages);

    setStatus("loading");
    stopwatch("Message bank changed");

    if (rawMessages == null) {
      stopwatch("Empty messages");
      setStatus("success");
      return;
    }

    stopwatch("Processing " + rawMessages.length + " messages");

    const startTime = new Date();

    // Filter messages based on lens
    const filteredMessages = rawMessages.filter((message) => {
      // Filter out messages with invalid eventAt
      /*
      if (message?.eventAt) {
        if (message?.eventAt.startsWith("XXXX-XX-XXT")) {
          return false;
        }
      }
*/
      if (message?.eventAt) {
        if (message.eventAt.startsWith("XXXX-XX-XXT")) {
          return false;
        }
      }

      const filterText = lens?.text;

      const show =
        filterText == null ||
        filterText === "" ||
        message?.subject?.includes(filterText) ||
        message?.at?.includes(filterText) ||
        message?.eventAt?.includes(filterText); // ← add optional chaining

      /*
      const show =
        filterText == null ||
        filterText === "" ||
        message?.subject.includes(filterText) ||
        message.at.includes(filterText) ||
        message.eventAt.includes(filterText);
*/

      return show;
    });

    setRuntimes((prev) => [
      ...prev,
      { event: "Filtered Messages", eventAt: zuluTime() },
    ]);

    setCount(filteredMessages.length);
    stopwatch("Set count");

    //    var m = sortByISOAt(rawMessages, "asc");
    var m = sortByISOAt(filteredMessages, "asc");
    stopwatch("Sort by ISO at again");

    console.log("MessageCards m", m);

    // Remove the first message if requested
    if (hideFirstMessage && m.length > 1) {
      m.shift();
      stopwatch("Hide first message");
    }

    console.log("MessageCards messages length", rawMessages.length);

    setSortedMessages(m);
    setProcessedMessages([...m]);

    const i = getTransitionIndex(m);
    setIndex(i);

    stopwatch("Get transition index");

    const p = m.slice(0, i);
    const c = m.slice(i);

    stopwatch("Create past and future lists");

    const endTime = new Date();
    setRuntime(endTime - startTime);
    stopwatch("Runtime " + humanIsoAge(startTime));

    setPriorMessages(p);
    setCurrentMessages(c);

    stopwatch("Read " + rawMessages.length + " events.");
    setStatus("success");
  }, [rawMessages, lens, hideFirstMessage]);

  // ============================================================================
  // MEMOIZED MESSAGES WITH STABLE KEYS
  // ============================================================================

  const exploreButtonsDisabled = agentInput?.exploreButtonsDisabled;

  const memoizedProcessedMessages = useMemo(() => {
    if (!processedMessages) return null;

    const messagesWithKeys = processedMessages.map((msg, idx) => ({
      ...msg,
      _stableKey: generateMessageKey(msg, idx),
    }));

    // Now expand unpacked alerts into the list
    const expandedMessages = [];

    messagesWithKeys.forEach((msg) => {
      const condition = msg?.thingData?.variables?.condition;

      // Generate alert group key (same as filterAndGroupAlerts)
      if (condition) {
        const signalId = msg.signalId || "unknown";
        const conditionType = condition.conditionType || "unknown";
        const alertGroupKey = `${signalId}-${conditionType}`;

        // Check if this alert group is unpacked
        if (msg._alertHistory && unpackedAlertGroups.has(alertGroupKey)) {
          // Insert ALL alerts from history instead of just the main one
          msg._alertHistory.forEach((historyMsg, histIdx) => {
            expandedMessages.push({
              ...historyMsg,
              _stableKey: generateMessageKey(
                historyMsg,
                `${msg._stableKey}-hist-${histIdx}`
              ),
              _alertGroupKey: alertGroupKey,
              _isUnpackedAlert: true,
            });
          });
          return; // Skip adding the main packed message
        }
      }

      // Add the message normally (packed or not an alert)
      if (condition && msg._alertHistory) {
        const signalId = msg.signalId || "unknown";
        const conditionType = condition.conditionType || "unknown";
        expandedMessages.push({
          ...msg,
          _alertGroupKey: `${signalId}-${conditionType}`,
        });
      } else {
        expandedMessages.push(msg);
      }
    });

    // Re-sort by time after expansion
    return expandedMessages.sort((a, b) => {
      const timeA = new Date(a.at || a.createdAt);
      const timeB = new Date(b.at || b.createdAt);
      return timeA - timeB;
    });
  }, [processedMessages, unpackedAlertGroups]);

  // ============================================================================
  // RENDER
  // ============================================================================

  console.log(
    "MessageCards memoizedProcessedMessages",
    memoizedProcessedMessages?.length
  );

  // Handle when there are NO messages at all
  if (!memoizedProcessedMessages || memoizedProcessedMessages.length === 0) {
    console.log("MessageCards memo: TAKING EARLY RETURN");
    return (
      <>
        {!hidePast && !exploreButtonsDisabled && (
          <GetMoreBug
            direction="past"
            position="top"
            onGetMore={() => messagesContext.getMorePrior(signal)}
            loading={loadingPrior}
            label="GET MORE PAST EVENTS"
            token={token}
            signal={signal}
          />
        )}

        <VisibilityWrapper signal={signal} token={props.token}>
          <>
            {!exploreButtonsDisabled && (
              <HideShowBug
                direction="past"
                onToggle={handleHideShowToggle}
                initialHidden={hidePast}
              />
            )}
            <ThingCard
              signal={signal}
              agentInput={{
                token: signal?.token,
                flavour: agentInput?.flavour,
                expand: agentInput?.expand,
                onlyImage: agentInput?.onlyImage,
              }}
              liveDataInterval={liveDataInterval}
              customer={customerData}
              product={product}
              userSubscription={userSubscription}
            />

            {!exploreButtonsDisabled && (
              <HideShowBug
                direction="future"
                onToggle={handleHideShowToggle}
                initialHidden={hidePast}
              />
            )}
          </>
        </VisibilityWrapper>
        {!hideFuture && !exploreButtonsDisabled && (
          <GetMoreBug
            direction="future"
            position="bottom"
            onGetMore={() => messagesContext.getMoreCurrent(signal)}
            loading={loadingMore}
            label="GET MORE FUTURE EVENTS"
            token={token}
            signal={signal}
          />
        )}
      </>
    );
  }
  console.log("MessageCards memo: PAST EARLY RETURN, rendering full");
  return (
    <>
      {/* GET MORE PAST - at the top */}
      {!hidePast && !exploreButtonsDisabled && (
        <GetMoreBug
          direction="past"
          position="top"
          onGetMore={() => messagesContext.getMorePrior(signal)}
          loading={loadingPrior}
          label="GET MORE PAST EVENTS"
          token={token}
          signal={signal}
        />
      )}

      {/*
<div>{rawMessages && rawMessages.map( (m)=>{
return (<>{m?.subject}{' '}{m?.at}<br/></>);

})}</div>
*/}
      {debugMode && (
        <>
          <div
            style={{ background: "yellow", padding: "4px", fontSize: "11px" }}
          >
            raw: {rawMessages?.length ?? "null"} | memo:{" "}
            {memoizedProcessedMessages?.length ?? "null"} | hidePast:{" "}
            {String(hidePast)} | hideFuture: {String(hideFuture)} |
            nearFutureOnly: {String(!!agentInput?.nearFutureOnly)} |
            exploreDisabled: {String(!!agentInput?.exploreButtonsDisabled)} |
            showNextFuture: {String(showNextFuture ?? "null")} | showLastPrior:{" "}
            {String(showLastPrior ?? "null")} | today:{" "}
            {new Date().toLocaleDateString("en-CA")}
          </div>

          <div
            style={{ background: "yellow", padding: "4px", fontSize: "11px" }}
          >
            raw: {rawMessages?.length ?? "null"} | memo:{" "}
            {memoizedProcessedMessages?.length ?? "null"} | hidePast:{" "}
            {String(hidePast)} | today: {new Date().toLocaleDateString("en-CA")}{" "}
            | futureCount:{" "}
            {memoizedProcessedMessages?.filter(
              (m) =>
                m.at?.slice(0, 10) >= new Date().toLocaleDateString("en-CA")
            ).length ?? 0}{" "}
            | pastCount:{" "}
            {memoizedProcessedMessages?.filter(
              (m) => m.at?.slice(0, 10) < new Date().toLocaleDateString("en-CA")
            ).length ?? 0}
          </div>
        </>
      )}

      <VisibilityWrapper signal={signal} token={props.token}>
        {memoizedProcessedMessages &&
          (() => {
            const componentsToRender = [];
            const now = new Date();
            const nowTime = new Date(
              now.getFullYear(),
              now.getMonth(),
              now.getDate()
            );

            const timezoneOffset = new Date().getTimezoneOffset();
            const nowTimeMs = now.getTime();

            // Counter for future messages when nearFutureOnly is true
            let futureMessageCount = 0;

            // Track if ThingCard has been rendered
            let thingCardRendered = false;
            let lastRenderedMessage = null;

            let nowBugRendered = false; // ← add this

            const todayStr = now.toLocaleDateString("en-CA"); // "2026-05-01" (ISO format)

            // Pre-calculate last past message index for nearFutureOnly
            let lastPastIndex = -1;
            for (let j = 0; j < memoizedProcessedMessages.length; j++) {
              const msgDateStr = memoizedProcessedMessages[j].at?.slice(0, 10);
              if (msgDateStr < todayStr) {
                lastPastIndex = j;
              }
            }

            console.log(
              "LOOP START memoizedProcessedMessages.length",
              memoizedProcessedMessages.length
            );
            for (let i = 0; i < memoizedProcessedMessages.length; i++) {
              const msg = memoizedProcessedMessages[i];
              console.log("LOOP i", i, msg?.subject?.slice(0, 30), msg?.at);
              // Then in the loop:

              let sanitizedAt = null;
              try {
                sanitizedAt = sanitizeDateline(msg.at);
              } catch (e) {
                console.error(e);
              }

              const currentMessageTime = new Date(sanitizedAt);
              const currentMessageTimeMs = currentMessageTime.getTime();
              /*
              // Check if this message should be hidden
              const isPastMessage = currentMessageTimeMs < nowTimeMs;
              const isFutureMessage = currentMessageTimeMs >= nowTimeMs;
*/
              const msgDateStr = msg.at?.slice(0, 10); // "2026-05-01"
              //const todayStr = now.toLocaleDateString('en-CA'); // "2026-05-01" (ISO format)

              const isPastMessage = msgDateStr < todayStr;
              const isFutureMessage = msgDateStr >= todayStr;

              let shouldHide =
                (isPastMessage && hidePast) || (isFutureMessage && hideFuture);

              // nearFutureOnly: only show the last past message
              if (
                agentInput?.nearFutureOnly &&
                isPastMessage &&
                i !== lastPastIndex
              ) {
                shouldHide = true;
              }

              // Additional hide: today's messages that appear before NowBug
              if (!nowBugRendered && isFutureMessage && hidePast) {
                shouldHide = true;
              }

              console.log("RENDER CHECK", msg.subject?.slice(0, 40), {
                at: msg.at,
                sanitizedAt,
                isPastMessage,
                isFutureMessage,
                hidePast,
                hideFuture,
                shouldHide,
              });

              // NEW: Time horizon limits
              if (showNextFuture && isFutureMessage) {
                const daysInFuture =
                  (currentMessageTimeMs - nowTimeMs) / (1000 * 60 * 60 * 24);
                if (daysInFuture > showNextFuture) {
                  shouldHide = true;
                }
              }

              if (showLastPrior && isPastMessage) {
                const daysInPast =
                  (nowTimeMs - currentMessageTimeMs) / (1000 * 60 * 60 * 24);
                if (daysInPast > showLastPrior) {
                  shouldHide = true;
                }
              }

              // Additional check for nearFutureOnly
              //if (agentInput?.nearFutureOnly && isFutureMessage) {
              if (agentInput?.nearFutureOnly && nowBugRendered) {
                if (futureMessageCount >= 3) {
                  shouldHide = true;
                } else {
                  futureMessageCount++;
                }
              }

              console.log(
                "LOOP shouldHide",
                i,
                shouldHide,
                isPastMessage,
                isFutureMessage,
                hidePast,
                hideFuture,
                showNextFuture,
                showLastPrior,
                agentInput?.nearFutureOnly
              );

              /*
                componentsToRender.push(
                  <div
                    style={{
                      background: "yellow",
                      border: "1px solid orange",
                      borderRadius: "4px",
                      padding: "8px",
                      margin: "4px",
                    }}
                  >
                    <div style={{ fontWeight: "bold", marginBottom: "4px" }}>
                      <span style={{ color: "#666" }}>
                        {msg.uuid?.slice(0, 4)}
                      </span>
                      {" | "}
                      <span>{msg.subject?.slice(0, 80)}</span>
                      {" | "}
                      <span style={{ color: "#0066cc" }}>{msg.at}</span>
                    </div>
                    <pre
                      style={{
                        fontSize: "10px",
                        margin: 0,
                        whiteSpace: "pre-wrap",
                        wordBreak: "break-all",
                        color: "#333",
                        maxHeight: "200px",
                        overflowY: "auto",
                      }}
                    >
                      {JSON.stringify(msg, null, 2)}
                    </pre>
                  </div>
                );
*/

              // NOW check if we should render
              if (!shouldHide) {
                const stableKey = msg._stableKey;

                // Insert temporal marker if there was a previous rendered message
                if (lastRenderedMessage) {
                  const markerDateline = shouldInsertTemporalMarker(
                    lastRenderedMessage,
                    msg
                  );
                  if (markerDateline) {
                    componentsToRender.push(
                      <TemporalMarker
                        key={`temporal-${stableKey}`}
                        dateline={markerDateline}
                      />
                    );
                  }
                }

                if (debugMode) {
                  componentsToRender.push(
                    <div
                      key={`debug-${stableKey}`}
                      style={{
                        background: "yellow",
                        border: "1px solid orange",
                        borderRadius: "4px",
                        padding: "8px",
                        margin: "4px",
                      }}
                    >
                      <div style={{ fontWeight: "bold", marginBottom: "4px" }}>
                        <span style={{ color: "#666" }}>
                          {msg.uuid?.slice(0, 4)}
                        </span>
                        {" | "}
                        <span>{msg.subject?.slice(0, 80)}</span>
                        {" | "}
                        <span style={{ color: "#0066cc" }}>{msg.at}</span>
                      </div>
                      <pre
                        style={{
                          fontSize: "10px",
                          margin: 0,
                          whiteSpace: "pre-wrap",
                          wordBreak: "break-all",
                          color: "#333",
                          maxHeight: "200px",
                          overflowY: "auto",
                        }}
                      >
                        {JSON.stringify(msg, null, 2)}
                      </pre>
                    </div>
                  );
                }

                console.log(
                  "MessageCards debug: pushed debug div, total componentsToRender",
                  componentsToRender.length
                );

                componentsToRender.push(
                  <React.Fragment key={stableKey}>
                    <a name={msg.at} style={{ scrollMarginTop: "100px" }} />
                    <MessageCard
                      key={stableKey}
                      message={msg}
                      token={token}
                      broadcast="room"
                      onThingReport={handleThingReport}
                      onMessageBugReport={handleMessageBugReport}
                      signal={signal}
                      isThingBugOpen={openThingBugKey === stableKey}
                      onThingBugClose={() => setOpenThingBugKey(null)}
                      isMessageBugOpen={openMessageBugKey === stableKey}
                      onMessageBugClose={() => setOpenMessageBugKey(null)}
                      alertGroupKey={msg._alertGroupKey}
                      isUnpackedAlert={msg._isUnpackedAlert}
                      isAlertUnpacked={
                        msg._alertGroupKey &&
                        unpackedAlertGroups.has(msg._alertGroupKey)
                      }
                      onToggleAlertPack={handleToggleAlertPack}
                    />
                  </React.Fragment>
                );

                // Update last rendered message
                lastRenderedMessage = msg;
              }

              // Handle ThingCard placement between messages
              if (i < memoizedProcessedMessages.length - 1) {
                const nextMsg = memoizedProcessedMessages[i + 1];

                /*
                const nextMsgSanitizedAt = sanitizeDateline(nextMsg.at);

                const nextMessageTime = new Date(nextMsgSanitizedAt);
                const nextMessageTimeMs = nextMessageTime.getTime();

                const isNowBetween =
                  (nowTimeMs > currentMessageTimeMs &&
                    nowTimeMs < nextMessageTimeMs) ||
                  (nowTimeMs === currentMessageTimeMs &&
                    nowTimeMs < nextMessageTimeMs) ||
                  (nowTimeMs > currentMessageTimeMs &&
                    nowTimeMs === nextMessageTimeMs);
*/

                const nextMsgDateStr = nextMsg.at?.slice(0, 10);
                const isNowBetween =
                  msgDateStr < todayStr && nextMsgDateStr >= todayStr;

                if (isNowBetween) {
                  nowBugRendered = true;
                  componentsToRender.push(
                    <React.Fragment key={`now-bug}`}>
                      {!exploreButtonsDisabled && (
                        <HideShowBug
                          direction="past"
                          onToggle={handleHideShowToggle}
                          initialHidden={hidePast}
                        />
                      )}
                      <ThingCard
                        signal={signal}
                        agentInput={{
                          token: signal?.token,
                          flavour: agentInput?.flavour,
                          expand: agentInput?.expand,
                          onlyImage: agentInput?.onlyImage,
                        }}
                        liveDataInterval={liveDataInterval}
                        customer={customerData}
                        product={product}
                        userSubscription={userSubscription}
                      />
                      {!exploreButtonsDisabled && (
                        <HideShowBug
                          direction="future"
                          onToggle={handleHideShowToggle}
                        />
                      )}
                    </React.Fragment>
                  );
                  thingCardRendered = true;
                }
              }
            }

            // Handle ThingCard at end (if now is after all messages)
            if (memoizedProcessedMessages.length > 0) {
              const lastMsg =
                memoizedProcessedMessages[memoizedProcessedMessages.length - 1];

              const lastMsgSanitizedAt = sanitizeDateline(lastMsg.at);

              const lastMessageTime = new Date(lastMsgSanitizedAt);
              const lastMessageTimeMs = lastMessageTime.getTime();

              const lastMsgDateStr = lastMsg.at?.slice(0, 10);
              if (lastMsgDateStr < todayStr) {
                //   if (nowTimeMs > lastMessageTimeMs) {
                nowBugRendered = true;
                componentsToRender.push(
                  <React.Fragment key="now-bug">
                    {!exploreButtonsDisabled && (
                      <HideShowBug
                        direction="past"
                        onToggle={handleHideShowToggle}
                        initialHidden={hidePast}
                      />
                    )}

                    <ThingCard
                      signal={signal}
                      agentInput={{
                        token: signal?.token,
                        flavour: agentInput?.flavour,
                        expand: agentInput?.expand,
                        onlyImage: agentInput?.onlyImage,
                      }}
                      liveDataInterval={liveDataInterval}
                      customer={customerData}
                      product={product}
                      userSubscription={userSubscription}
                    />

                    {!exploreButtonsDisabled && (
                      <HideShowBug
                        direction="future"
                        onToggle={handleHideShowToggle}
                      />
                    )}
                  </React.Fragment>
                );
                thingCardRendered = true;
              }
            }

            // Handle ThingCard at start (if now is before all messages)
            if (memoizedProcessedMessages.length > 0) {
              const firstMsg = memoizedProcessedMessages[0];
              const firstMessageTime = new Date(firstMsg.at);
              const firstMessageTimeMs = firstMessageTime.getTime();

              const firstMsgDateStr = firstMsg.at?.slice(0, 10);
              if (firstMsgDateStr >= todayStr) {
                //    if (nowTimeMs < firstMessageTimeMs) {
                nowBugRendered = true;
                componentsToRender.unshift(
                  <React.Fragment key="now-bug">
                    {!exploreButtonsDisabled && (
                      <HideShowBug
                        direction="past"
                        onToggle={handleHideShowToggle}
                      />
                    )}
                    <ThingCard
                      signal={signal}
                      agentInput={{
                        token: signal?.token,
                        flavour: agentInput?.flavour,
                        expand: agentInput?.expand,
                        onlyImage: agentInput?.onlyImage,
                      }}
                      liveDataInterval={liveDataInterval}
                      customer={customerData}
                      product={product}
                      userSubscription={userSubscription}
                    />

                    {!exploreButtonsDisabled && (
                      <HideShowBug
                        direction="future"
                        onToggle={handleHideShowToggle}
                      />
                    )}
                  </React.Fragment>
                );
                thingCardRendered = true;
              }
            }

            // Fallback: if ThingCard was never rendered, force render it
            if (!thingCardRendered) {
              componentsToRender.push(
                <React.Fragment key="thing-card-fallback">
                  {!exploreButtonsDisabled && (
                    <HideShowBug
                      direction="past"
                      onToggle={handleHideShowToggle}
                    />
                  )}
                  <ThingCard
                    signal={signal}
                    agentInput={{
                      token: signal?.token,
                      flavour: agentInput?.flavour,
                      expand: agentInput?.expand,
                      onlyImage: agentInput?.onlyImage,
                    }}
                    liveDataInterval={liveDataInterval}
                    customer={customerData}
                    product={product}
                    userSubscription={userSubscription}
                  />
                  {!exploreButtonsDisabled && (
                    <HideShowBug
                      direction="future"
                      onToggle={handleHideShowToggle}
                    />
                  )}
                </React.Fragment>
              );
            }

            console.log(
              "MessageCards debug: returning componentsToRender",
              componentsToRender.length
            );

            console.log(
              "FINAL componentsToRender length",
              componentsToRender.length,
              componentsToRender.map((c) => c.key)
            );
            return componentsToRender;
          })()}
      </VisibilityWrapper>
      {/* GET MORE FUTURE - at the bottom */}
      {!hideFuture && !exploreButtonsDisabled && (
        <GetMoreBug
          direction="future"
          position="bottom"
          onGetMore={() => messagesContext.getMoreCurrent(signal)}
          loading={loadingMore}
          label="GET MORE FUTURE EVENTS"
          token={token}
          signal={signal}
        />
      )}
    </>
  );
};

export default MessageCards;
