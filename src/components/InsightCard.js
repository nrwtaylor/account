import React, { useState, useEffect } from "react";
import { Box, Typography, Link } from "@mui/material";

import { useStripeData } from "util/functions";
import LoadingIndicator from "./LoadingIndicator";

export default function InsightCard({ uuid, subject, subscriptionText , subscription = null}) {
  const { getInsight } = useStripeData();

  const [insight, setInsight] = useState(null);
  const [insightLoading, setInsightLoading] = useState(false);
  const [insightError, setInsightError] = useState(null);

const { itemId: subscriptionId } = subscription ?? {};

useEffect(() => {
  setInsight(null);
  setInsightError(null);
  setInsightLoading(false);
}, [uuid, subject]);


  useEffect(() => {
    if (!uuid || !subject || !subscriptionText) return;

    console.log("InsightCard firing", { uuid, subject, subscriptionText });

    setInsightLoading(true);
    setInsightError(null);

    getInsight(uuid, subject, subscriptionText, subscriptionId)
      .then((response) => {
        setInsight(response?.insight ?? null);
      })
      .catch((err) => {
        console.error("InsightCard getInsight failed", err);
        setInsightError(err.message);
      })
      .finally(() => setInsightLoading(false));

  }, [uuid, subject, subscriptionText]);

  if (!subject || !subscriptionText) return null;

  const lines = (insight?.response ?? "").split("\n");
  const linkLines = lines.filter(l => l.trim().startsWith("http"));
  const textLines = lines.filter(l => !l.trim().startsWith("http"));
  const responseText = textLines.join("\n").trimEnd();



  return (
    <Box py={2}>
      {insightLoading && <LoadingIndicator />}
      {insightError && (
        <Typography color="error" fontSize={13}>{insightError}</Typography>
      )}


      {insight && (
        <>
          <Box p={2} bgcolor="#f5f5f5" borderRadius={1}>
            <Typography
              variant="body2"
              component="pre"
              sx={{ whiteSpace: "pre-wrap", wordBreak: "break-word", fontFamily: "inherit" }}
            >
              {responseText}
            </Typography>
          </Box>

          {linkLines.length > 0 && (
            <Box mt={1} px={1} display="flex" flexDirection="column" gap={0.5}>
              {linkLines.map((url, i) => (
                <Link
                  key={i}
                  href={url.trim()}
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="caption"
                  sx={{ color: "#1a5f8a" }}
                >
                  {url.trim()}
                </Link>
              ))}
            </Box>
          )}

<Box mt={1} px={1.5} py={1} bgcolor="#f5f5f5" borderRadius={1}>
  <Typography variant="caption" color="textSecondary" sx={{ lineHeight: 1.4 }}>
    Assembled by a language model from public sources. Sources are suggested starting points — verify before acting.
    This is not professional, legal, or financial advice.
  </Typography>
</Box>


        </>
      )}
    </Box>
  );





  return (
    <Box py={2}>
      {insightLoading && <LoadingIndicator />}
      {insightError && (
        <Typography color="error" fontSize={13}>{insightError}</Typography>
      )}
      {insight && (
        <Box p={2} bgcolor="#f5f5f5" borderRadius={1}>
          <Typography
            variant="body2"
            component="pre"
            sx={{ whiteSpace: "pre-wrap", wordBreak: "break-word", fontFamily: "inherit" }}
          >
            {insight.response}
          </Typography>
        </Box>
 




     )}




    </Box>
  );
}
