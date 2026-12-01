// Event.js
import React, { useState, useEffect } from "react";

import LoadingIndicator from "./LoadingIndicator";
import HistoryChart from "./HistoryChart";
import PredictionChart from "./PredictionChart";
import InstructionCard from "./InstructionCard";
import InsightCard from "./InsightCard";

import InviteCards from "./InviteCards";
import SubscriptionPills from "./SubscriptionPills";

import MessageCard from "./MessageCard";

//import { useStripeData } from "util/StripeContext";
import { useStripe } from "util/StripeContext";
import { useStripeData } from "util/functions";
import { useThing } from "util/ThingContext";

import { transformThingsToEvents } from "util/MessagesContext";
import { TimeBug } from "./TimeBug";

import { useSubscriber } from "util/SubscriberContext";


import { formatTemporalOffset } from "stack-js/src/util/time";
import { Container, Typography, Box, Divider } from "@mui/material";

import { useAuth } from "util/auth";

const format = (p) => {
  const tagline = p.tagline ?? p.data?.tagline;
  return tagline ? `${p.name} — ${tagline}` : p.name;
};


export default function Event({ type, uuid }) {
  const { user } = useAuth();

  const { things } = useThing();

  const { getSubscriberThing, getInsight } = useStripeData();
  const { userSubscriptions, products } = useStripe();

const {token} = useSubscriber();

  console.log("Event useStripe data", { userSubscriptions, products });

  //const { getInsight, userSubscription } = useStripeData();
  const [insight, setInsight] = useState(null);
  const [insightLoading, setInsightLoading] = useState(false);
  const [insightError, setInsightError] = useState(null);

  const [subscriptionText, setSubscriptionText] = useState(null);
const [matchedSubscription, setMatchedSubscription] = useState(null);
  const [message, setMessage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const [notFound, setNotFound] = useState(false);

  const [subscriptionInvites, setSubscriptionInvites] = useState();

  const [showDebug, setShowDebug] = useState(true);
  const isVisualDebug = process.env.NEXT_PUBLIC_VISUAL_DEBUG === "true";

  const isAccessDenied =
    !message?.thingData &&
    subscriptionInvites &&
    subscriptionInvites.length > 0;

  const activeProductIds = new Set(
    (userSubscriptions ?? []).map((s) => s.productId)
  );
  const connectedProducts =
    products?.filter((p) => subscriptionInvites?.includes(p.itemId)) ?? [];
  const unsubscribedSubscriptions = connectedProducts
    .filter((p) => !activeProductIds.has(p.productId))
    .map((p) => p.itemId);

  // Levenshtein distance
  function levenshtein(a, b) {
    const dp = Array.from({ length: a.length + 1 }, (_, i) =>
      Array.from({ length: b.length + 1 }, (_, j) =>
        i === 0 ? j : j === 0 ? i : 0
      )
    );
    for (let i = 1; i <= a.length; i++)
      for (let j = 1; j <= b.length; j++)
        dp[i][j] =
          a[i - 1] === b[j - 1]
            ? dp[i - 1][j - 1]
            : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    return dp[a.length][b.length];
  }

function resolveSubscriptionText(subscriptionInvites, userSubscriptions, products, subject) {
  if (!subscriptionInvites?.length || !userSubscriptions?.length || !products?.length) return null;

  const invitedProducts = products.filter(p => subscriptionInvites.includes(p.itemId));
  console.log("invitedProducts", invitedProducts);

  const activeProductIds = new Set(userSubscriptions.map(s => s.productId));
  const matches = invitedProducts.filter(p => activeProductIds.has(p.productId));
  console.log("active matches", matches);

  if (!matches.length) return null;
  if (matches.length === 1) return matches[0];

  // Keyword relevance tiebreak
  const subjectLower = subject.toLowerCase();
  const score = (p) => {
    const haystack = `${p.name} ${p.data?.tagline ?? p.tagline ?? ""}`.toLowerCase();
    const needles = subjectLower.split(/\s+/);
    return needles.filter(w => w.length > 3 && haystack.includes(w)).length;
  };

  return matches.reduce((best, p) => {
    const s = score(p);
    return s > best.score ? { p, score: s } : best;
  }, { p: matches[0], score: -1 }).p;
}

function derpdoopresolveSubscriptionText(subscriptionInvites, userSubscriptions, products, subject) {
  if (!subscriptionInvites?.length || !userSubscriptions?.length || !products?.length) return null;

  // Find products whose itemId is in subscriptionInvites
  const invitedProducts = products.filter(p => subscriptionInvites.includes(p.itemId));
  console.log("invitedProducts", invitedProducts);

  // Cross-reference against active userSubscriptions via productId
  const activeProductIds = new Set(userSubscriptions.map(s => s.productId));
  const matches = invitedProducts.filter(p => activeProductIds.has(p.productId));
  console.log("active matches", matches);

  if (!matches.length) return null;


  if (matches.length === 1) return format(matches[0]);

  // Levenshtein tiebreak against subject
  const levenshtein = (a, b) => {
    const dp = Array.from({ length: a.length + 1 }, (_, i) =>
      Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
    );
    for (let i = 1; i <= a.length; i++)
      for (let j = 1; j <= b.length; j++)
        dp[i][j] = a[i-1] === b[j-1]
          ? dp[i-1][j-1]
          : 1 + Math.min(dp[i-1][j], dp[i][j-1], dp[i-1][j-1]);
    return dp[a.length][b.length];
  };

  const subjectLower = subject.toLowerCase();
  const winner = matches.reduce((best, p) => {
    const score = levenshtein(subjectLower, p.name.toLowerCase());
    return score < best.score ? { p, score } : best;
  }, { p: matches[0], score: Infinity }).p;

  return format(winner);
}

  function derpresolveSubscriptionText(
    subscriptionInvites,
    userSubscriptions,
    products,
    subject
  ) {
    if (
      !subscriptionInvites?.length ||
      !userSubscriptions?.length ||
      !products?.length
    )
      return null;

    // Find products whose itemId is in subscriptionInvites
    const invitedProducts = products.filter((p) =>
      subscriptionInvites.includes(p.itemId)
    );
    console.log("invitedProducts", invitedProducts);

    // Cross-reference against active userSubscriptions via productId
    const activeProductIds = new Set(userSubscriptions.map((s) => s.productId));

    const matches = invitedProducts.filter((p) =>
      activeProductIds.has(p.productId)
    );
    console.log("active matches", matches);

    if (!matches.length) return null;
    if (matches.length === 1) return matches[0].name;

    // Multiple — Levenshtein against subject
    const subjectLower = (subject ?? "").toLowerCase();
    const scored = matches.map((p) => ({
      name: p.name,
      score: levenshtein(subjectLower, (p.name ?? "").toLowerCase()),
    }));
    scored.sort((a, b) => a.score - b.score);
    console.log("levenshtein scored", scored);

    return scored[0].name;
  }


useEffect(() => {
  if (!uuid) return;
  setMessage(null);
  setSubscriptionInvites(undefined);
  setSubscriptionText(null);
  setNotFound(false);
  setError(null);
}, [uuid]);

  //const isLoggedIn = !!user;
/*
  useEffect(() => {
    if (!uuid || !message?.subject || !subscriptionText) return;

    console.log("getInsight firing", {
      uuid,
      subject: message.subject,
      subscriptionText,
    });

    setInsightLoading(true);
    setInsightError(null);

    getInsight(uuid, message.subject, subscriptionText)
      .then((response) => {
        console.log("Event insight response", response);
        setInsight(response?.insight ?? null);
      })
      .catch((err) => {
        console.error("Event: getInsight failed", err);
        setInsightError(err.message);
      })
      .finally(() => setInsightLoading(false));
  }, [uuid, message?.subject, subscriptionText]);
*/
/*
  useEffect(() => {
    if (
      !subscriptionInvites?.length ||
      !userSubscriptions?.length ||
      !products?.length ||
      !message?.subject
    )
      return;

    const text = resolveSubscriptionText(
      subscriptionInvites,
      userSubscriptions,
      products,
      message.subject
    );
    console.log("resolved subscriptionText", text);
    setSubscriptionText(text ?? "More Events");
  }, [subscriptionInvites, userSubscriptions, products, message?.subject]);
*/

useEffect(() => {
  if (
    !subscriptionInvites?.length ||
    !userSubscriptions?.length ||
    !products?.length ||
    !message?.subject
  ) return;

  const format = (p) => {
    const tagline = p.tagline ?? p.data?.tagline;
    return tagline ? `${p.name} — ${tagline}` : p.name;
  };

  const match = resolveSubscriptionText(subscriptionInvites, userSubscriptions, products, message.subject);
  console.log("resolved match", match);
  setSubscriptionText(match ? format(match) : "More Events");
  setMatchedSubscription(match ?? null);
}, [subscriptionInvites, userSubscriptions, products, message?.subject]);

  useEffect(() => {
    if (!uuid) return;

    const cached = things.get(uuid);
    if (cached) {
      setMessage({ subject: cached?.subject, thingData: cached });
    //  return;
  // fall through to getSubscriberThing to get invites
    }

    setLoading(true);
    setError(null);

    getSubscriberThing(uuid)
      .then(async (data) => {
        console.log("Event: getSubscriberThing response", data);
        if (data?.ok === "OK") {
          const events = await transformThingsToEvents([data?.thing]);
          const event = events[0];
          setMessage(event);

          setSubscriptionInvites(data?.invites ?? []);

          //  setMessage({ subject: data?.thing?.subject, thingData: data?.thing });
        } else {
          if (data?.invites?.length > 0) {
            setSubscriptionInvites(data.invites);
          } else if (
            Array.isArray(data?.invites) &&
            data.invites.length === 0
          ) {
            setNotFound(true);
          } else {
            setError(data?.error ?? "Unable to load event");
          }
        }
      })
      .catch((e) => {
        console.error("Event: getSubscriberThing failed", e);
        setError(e.message);
      })
      .finally(() => setLoading(false));
  }, [uuid]);

  const condition = message?.thingData?.variables?.condition;
  const isAlert = !!condition;
  const isResolved = condition?.reason === "condition_resolved";
  const forecast = message?.thingData?.variables?.forecast;
  const isForecast = message?.isForecast;
  const prediction = message?.thingData?.variables?.prediction;
  const isPrediction = !!prediction;
  const instructionVars =
    message?.thingData?.variables?.instruction ??
    message?.thingData?.variables?.instruction;
  const isInstruction = !!instructionVars;
  const url = message?.url ?? "";

  // Parse subject for chart params
  let chartSignalId = null;
  let chartCollection = null;
  let chartItemKey = null;
  let forecastThreshold = null;
  let forecastPath = null;
  let forecastBreachPoint = null;

  if (isForecast && message?.subject) {
    const uuidMatch = message.subject.match(
      /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})-(.+)$/i
    );
    if (uuidMatch) {
      chartSignalId = uuidMatch[1];
      const parts = uuidMatch[2].split("-");
      if (parts.length >= 3) {
        chartCollection = parts[0];
        chartItemKey = parts[1];
        if (forecast) {
          forecastThreshold = forecast.threshold;
          forecastPath = forecast.projectedPath;
          forecastBreachPoint = forecast.breachPoint;
        }
      }
    }
  }

  // --- Status states ---

  if (loading) {
    return (
      <Container maxWidth="md">
        <Box py={4}>
          <LoadingIndicator />
        </Box>
      </Container>
    );
  }

  if (notFound) {
    return (
      <Container maxWidth="md">
        <Box py={6} textAlign="center">
          <Typography variant="h5" gutterBottom>
            This link doesn't match anything we have on record.
          </Typography>
          <Typography color="textSecondary">
            It may have expired, been removed, or the link could be incorrect.
          </Typography>
        </Box>
      </Container>
    );
  }

  if (isAccessDenied) {
    return (
      <Container maxWidth="md">
        <Box py={6} textAlign="center">
          <Typography variant="h5" gutterBottom>
            This content is available to subscribers only.
          </Typography>

          <Typography
            variant="caption"
            color="textSecondary"
            sx={{ mb: 4, display: "block" }}
          >
            Already a subscriber? Log in above.
          </Typography>

          <Typography color="textSecondary" sx={{ mb: 4 }}>
            You've been invited to access exclusive content. Any of the
            subscriptions below will unlock what you're looking for — some
            include a special offer to get you started.
          </Typography>

          <InviteCards filter={subscriptionInvites} />
        </Box>
      </Container>
    );
  }

  if (error) {
    return (
      <Container maxWidth="md">
        <Box py={4}>
          <Typography variant="h6" color="error" gutterBottom>
            Unable to load event
          </Typography>
          <Typography color="textSecondary" fontSize={13}>
            {error}
          </Typography>
          {/* Debug */}
          <Box
            mt={2}
            p={2}
            bgcolor="#fff3f3"
            borderRadius={1}
            fontFamily="monospace"
            fontSize={11}
          >
            <div>
              <strong>UUID:</strong> {uuid}
            </div>
            <div>
              <strong>Type:</strong> {type}
            </div>
          </Box>
        </Box>
      </Container>
    );
  }

  if (!message) {
    return (
      <Container maxWidth="md">
        <Box py={4}>
          <Typography color="textSecondary">Event not found.</Typography>
        </Box>
      </Container>
    );
  }

  // --- Styles ---
  const infoStyle = { fontSize: "13px", color: "#666", marginBottom: "8px" };
  const sectionStyle = {
    marginTop: "16px",
    paddingTop: "12px",
    borderTop: "1px solid #e0e0e0",
  };
  const sectionTitleStyle = {
    fontSize: "12px",
    fontWeight: "600",
    color: "#999",
    marginBottom: "8px",
    textTransform: "uppercase",
  };

  return (
    <>
      <SubscriptionPills subscriptions={subscriptionInvites} />
      <MessageCard
        message={message}
        onMessageBugReport={() => {}}
        hideTimeBug={true}
      />
{/*
            <TimeBug
              uuid={message?.uuid}
              collection={"event"}
              mustShow={true}
              isVisible={true}
              message={message}
              token={props?.token}
              signal={message?.thingData?.variables?.signal}
              onVisibilityChange={null}
              messageRef={null}
            />
*/}

      <InsightCard
        uuid={uuid}
        subject={message?.subject}
        subscriptionText={subscriptionText}
subscription={matchedSubscription} 
     />


      <Container maxWidth="md">
        <Box py={3}>
          {isVisualDebug && (
            <Box mb={2}>
              <Box
                onClick={() => setShowDebug((p) => !p)}
                sx={{
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 1,
                  mb: 1,
                }}
              >
                <Box
                  sx={{
                    width: 10,
                    height: 10,
                    borderRadius: "50%",
                    bgcolor: "#f5c400",
                  }}
                />
                <Typography
                  variant="caption"
                  fontFamily="monospace"
                  color="#f5c400"
                  sx={{ userSelect: "none" }}
                >
                  DEBUG {showDebug ? "▾" : "▸"}
                </Typography>
              </Box>

              {showDebug && (
                <Box
                  p={2}
                  bgcolor="#fffbe6"
                  border="1px solid #f5c400"
                  borderRadius={1}
                >
                  <Typography variant="h5" gutterBottom>
                    {isAlert
                      ? "Alert"
                      : type.charAt(0).toUpperCase() + type.slice(1)}{" "}
                    Details
                  </Typography>
                  <Divider sx={{ mb: 2 }} />

                  {/* Debug dump — remove once confirmed working */}
                  <Box mb={2} p={2} bgcolor="#f5f5f5" borderRadius={1}>
                    <Typography variant="caption" fontFamily="monospace">
                      <strong>uuid:</strong> {uuid} &nbsp;|&nbsp;
                      <strong>type:</strong> {type} &nbsp;|&nbsp;
                      <strong>subject:</strong> {message?.subject ?? "—"}
                    </Typography>
                  </Box>

                  <Typography variant="caption" fontFamily="monospace">
                    <strong>uuid:</strong> {uuid} &nbsp;|&nbsp;
                    <strong>type:</strong> {type} &nbsp;|&nbsp;
                    <strong>subject:</strong> {message?.subject ?? "—"}
                  </Typography>
                  <pre
                    style={{
                      fontSize: 11,
                      marginTop: 8,
                      overflow: "auto",
                      maxHeight: 300,
                    }}
                  >
                    {JSON.stringify(message, null, 2)}
                  </pre>
                </Box>
              )}
            </Box>
          )}

          {/* Alert vs Event */}
          {isAlert ? (
            <>
              <div style={infoStyle}>
                <strong>Status:</strong> {isResolved ? "Resolved" : "Triggered"}
              </div>
              <div style={infoStyle}>
                <strong>Condition Type:</strong> {condition.conditionType}
              </div>
              {condition.alert?.value !== undefined && (
                <div style={infoStyle}>
                  <strong>Current Value:</strong> {condition.alert.value}
                </div>
              )}
              {condition.alert?.threshold !== undefined && (
                <div style={infoStyle}>
                  <strong>Threshold:</strong> {condition.alert.threshold}
                </div>
              )}
              {condition.alert?.daysUntil !== undefined && (
                <div style={infoStyle}>
                  <strong>Days Until:</strong> {condition.alert.daysUntil}
                </div>
              )}
              <div style={infoStyle}>
                <strong>When:</strong> {formatTemporalOffset(message?.at)}
              </div>
              <div style={infoStyle}>
                <strong>Alert Time:</strong>{" "}
                {new Date(message?.at).toLocaleString()}
              </div>
            </>
          ) : (
            <>
              <div style={infoStyle}>
                <strong>When:</strong>{" "}
                {formatTemporalOffset(message?.eventAt || message?.at)}
              </div>
              <div style={infoStyle}>
                <strong>Event Time:</strong> {message?.eventAt || message?.at}
              </div>
            </>
          )}

          {/* Forecast Chart */}
          {isForecast && chartSignalId && chartCollection && chartItemKey && (
            <div style={sectionStyle}>
              <div style={sectionTitleStyle}>Forecast Visualization</div>
              <HistoryChart
                signalId={chartSignalId}
                collection={
                  chartCollection === "sensors" ? "Sensors" : chartCollection
                }
                itemKey={chartItemKey}
                timestep="5m"
                maxAgeDays={7}
                unit=""
                forecastThreshold={forecastThreshold}
                forecastBreachPath={forecastPath}
                forecastBreachPoint={forecastBreachPoint}
                showForecastPaths={false}
              />
            </div>
          )}

          {isPrediction && (
            <div style={sectionStyle}>
              <div style={sectionTitleStyle}>Prediction</div>
              <PredictionChart
                signalId={chartSignalId}
                collection={
                  chartCollection === "sensors" ? "Sensors" : chartCollection
                }
                itemKey={chartItemKey}
                message={message}
              />
            </div>
          )}

          {isInstruction && (
            <div style={sectionStyle}>
              <div style={sectionTitleStyle}>Instruction</div>
              <InstructionCard message={message} onClose={() => {}} />
            </div>
          )}
        </Box>

        {unsubscribedSubscriptions?.length > 0 && (
          <InviteCards filter={unsubscribedSubscriptions} />
        )}
      </Container>
    </>
  );
}
