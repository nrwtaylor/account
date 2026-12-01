import React, { useState, useEffect, useRef } from "react";
import { IconButton, Typography, Box } from "@mui/material";

import { lens, useLens } from "./../util/LensContext";
import { useManifests } from "./../util/ManifestsContext";

import { stripHtml } from "stack-js/src/util/html.js";

import { humanRuntime, age, humanTime } from "stack-js/src/util/time.js";

import { stripRepeatedWhitespace } from "stack-js/src/util/dateline.js";

const boxBlue = "#1b749e";

var testStyle = {
  whiteSpace: "pre-line",
  fontWeight: "500",
  color: "#ffffff",
  //  background: "#0c387194", // Semi-transparent background
  background: boxBlue,
  borderRadius: "7px", // More rounded corners for a bubble effect
  padding: "10px 10px 10px 10px", // Increased padding for top and bottom
  marginBottom: "2px", // Space between messages
  lineHeight: "1.4", // Adjust line height for readability
  fontSize: "14px", // Smaller font size for SMS-like appearance
  //  maxWidth: "90%", // Limit the width of the bubble
  //  alignSelf: "flex-start", // Align to the left (for incoming messages)
  //  display: "inline-block", // Make it behave like a block element
};

export default function Message(props) {
  //  var { message, score, agentInput, url } = props;

  var {
    message,
    score,
    agentInput,
    url,
    hasAlertHistory,
    isAlertUnpacked,
    isUnpackedAlert,
    alertGroupKey, // ADD THIS
    onToggleAlertPack,
  } = props;

  const { lens, count } = useLens();
  const { getManifest } = useManifests(message?.signalId);

  const subject = message?.subject || "";
  const uuidMatch = subject.match(
    /[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/i
  );

  let forecastUuid = null;
  if (uuidMatch) {
    forecastUuid = uuidMatch[0];
  }

  const manifest = getManifest(forecastUuid);

  const [style, setStyle] = useState({ ...testStyle });

  function simpleUrl(url) {
    // Remove protocol (http:// or https://)
    let cleanUrl = url.replace(/^https?:\/\//, "");

    // Remove everything after the first '/' after the domain
    cleanUrl = cleanUrl.split("/")[0];

    return cleanUrl;
  }

  // Extract UUID from forecast subject and fetch manifest
  useEffect(() => {
    // Extract UUID from subject using regex
    const subject = message?.subject || "";
    const uuidMatch = subject.match(
      /[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/i
    );

    if (uuidMatch) {
      const forecastUuid = uuidMatch[0];
      console.log("Message: Found forecast UUID:", forecastUuid);

      // Fetch manifest if not already cached
      //    if (!manifests[forecastUuid]) {
      // You'll need to pass the appropriate token here
      //derp//        fetchManifest(forecastUuid);
      //     }
    }
  }, [message?.subject]);

  useEffect(() => {
    const condition = message?.thingData?.variables?.condition;
    const forecast = message?.thingData?.variables?.forecast;

    if (!condition && !forecast) return;

    let statusColor;
    let borderStyle = "none";
    let boxShadow = "none";
    let textColor = "#ffffff"; // Default white text
    let backgroundColor;

    // Handle forecast messages
    if (forecast) {
      backgroundColor = "#ffffff"; // White background
      textColor = "#ef4444"; // Red text
      borderStyle = "2px dashed #ef4444"; // Red dashed border
      boxShadow = "0 2px 8px rgba(239, 68, 68, 0.2)"; // Subtle red glow
    }
    // Handle condition alerts
    else if (condition) {
      const isResolved = condition.reason === "condition_resolved";
      const conditionType = condition.conditionType;

      // Special handling for event alerts
      if (!isResolved && conditionType === "eventDaysAway") {
        backgroundColor = "#3b82f6"; // Blue
      } else {
        backgroundColor = isResolved ? "#10b981" : "#ef4444"; // Green or Red
      }
    }

    setStyle((prevStyle) => ({
      ...prevStyle,
      background: backgroundColor,
      color: textColor,
      border: borderStyle,
      boxShadow: boxShadow,
    }));
  }, [
    message?.thingData?.variables?.condition,
    message?.thingData?.variables?.forecast,
  ]);

  function conditionWithSimpleUrl(inputString) {
    // Regex to find URL-like patterns at the end of the string
    const urlRegex = /(https?:\/\/[^\s]+)/;

    // Find the last URL in the string
    const match = inputString.match(urlRegex);

    if (match) {
      // Get the full matched URL
      const fullUrl = match[0];

      // Replace the full URL with its simplified version
      return inputString.replace(fullUrl, simpleUrl(fullUrl));
    }

    // Return original string if no URL found
    return inputString;
  }

  function filterMessageTokens(message, removeTokens) {
    // Split the message into tokens by whitespace
    const tokens = message.split(/\s+/);

    // Filter out tokens that include any of the phrases in removeTokens
    const filteredTokens = tokens.filter((token) => {
      return !removeTokens.some((removeToken) => token.includes(removeToken));
    });

    // Reassemble the string from the filtered tokens
    return filteredTokens.join(" ");
  }

  function filterMessageUrls(message, url) {
    // Split the message into tokens based on spaces
    const tokens = message.split(" ");

    // Check if the last token is the same as the url
    if (tokens[tokens.length - 1] !== url) {
      // Check if the url appears anywhere in the message
      const urlIndex = tokens.indexOf(url);
      if (urlIndex !== -1) {
        // Remove the token if it matches the url
        tokens.splice(urlIndex, 1);
      }
    }

    // Join the tokens back into a single string and return it
    return tokens.join(" ");
  }

  useEffect(() => {
    // Skip color interpolation if this is a condition alert
    //    if (message?.thingData?.variables?.condition) return;

    // Skip color interpolation if this is a condition alert or forecast
    if (
      message?.thingData?.variables?.condition ||
      message?.thingData?.variables?.forecast
    )
      return;

    const lightestColor = "#6f6f6f"; // Light gray
    // const darkestColor = "#0c3871"; // Dark blue
    const darkestColor = boxBlue;

    if (lens?.text == null || lens?.text === "") {
      setStyle((prevStyle) => ({
        ...prevStyle,
        background: darkestColor, // Define the lightest and darkest colors
      }));

      return;
    }

    // Define the lightest and darkest colors

    // Function to interpolate between two colors
    const interpolateColor = (color1, color2, factor) => {
      const r1 = parseInt(color1.slice(1, 3), 16);
      const g1 = parseInt(color1.slice(3, 5), 16);
      const b1 = parseInt(color1.slice(5, 7), 16);

      const r2 = parseInt(color2.slice(1, 3), 16);
      const g2 = parseInt(color2.slice(3, 5), 16);
      const b2 = parseInt(color2.slice(5, 7), 16);

      const r = Math.round(r1 + (r2 - r1) * factor);
      const g = Math.round(g1 + (g2 - g1) * factor);
      const b = Math.round(b1 + (b2 - b1) * factor);

      return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
    };

    // Cap the score at 6
    const cappedScore = Math.min(score, 6);
    // Calculate the interpolation factor (0 to 1)
    const factor = cappedScore / 6;

    // Calculate the new background color based on the score
    const newBackgroundColor = interpolateColor(
      lightestColor,
      darkestColor,
      factor
    );

    console.log("MessageCard newBackgroundColor", newBackgroundColor, score);

    setStyle((prevStyle) => ({
      ...prevStyle,
      background: newBackgroundColor,
    }));
  }, [score, message?.thingData?.variables?.condition]);

  useEffect(() => {
    if (url == null && !message?.thingData?.variables?.condition) {
      setStyle((prevStyle) => ({
        ...prevStyle,
        //  color: "#000000", // Set text color to black
        border: "5px solid grey",
        // background: "#ffffff",
      }));
    }
    //}, [url]);
  }, [url, message?.thingData?.variables?.condition]);

  //const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

  const uuidRegex =
    /[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/i;

  let conditionedMessage =
    message && message.subject
      ? message.subject
          .replace("|", "\n") // Replace '|' with a newline
          .split(" ") // Split the message into tokens
          .filter((token) => !uuidRegex.test(token)) // Filter out tokens that match the UUID regex
          .join(" ") // Join the remaining tokens back into a string
      : "meep"; // Default to an empty string if message or subject is not defined

  conditionedMessage = stripHtml(conditionedMessage);
  conditionedMessage = stripRepeatedWhitespace(conditionedMessage);

  //conditionedMessage = filterMessageUrls(conditionedMessage, url);
  conditionedMessage = filterMessageTokens(conditionedMessage, [
    ".ics",
    "/ics",
    "ics",
  ]);
  conditionedMessage = filterMessageTokens(conditionedMessage, [".txt"]);

  conditionedMessage = conditionWithSimpleUrl(conditionedMessage);

  if (message?.thingData?.variables?.condition) {
    const condition = message.thingData.variables.condition;
    const type = condition.conditionType.toUpperCase();
    const isResolved = condition.reason === "condition_resolved";

    let statusText;
    if (!isResolved && condition.conditionType === "eventDaysAway") {
      const daysUntil = condition.alert?.daysUntil;
      statusText = `${daysUntil} DAY REMINDER`;
    } else if (isResolved) {
      statusText = "ALERT RESOLVED";
    } else {
      statusText = "ALERT";
    }

    conditionedMessage += " " + type + " " + statusText;

    if (message.thingData.variables.condition?.alert) {
      if (message.thingData.variables.condition?.alert?.value) {
        conditionedMessage +=
          " " + message.thingData.variables.condition?.alert?.value;
      }
    }
  }
  let statusText;
  if (message?.thingData?.variables?.forecast) {
    const localeTime = new Date(message?.eventAt).toLocaleString("en-US", {
      dateStyle: "full",
      timeStyle: "long",
    });
    const variables = message?.thingData?.variables;

    // Extract UUID and get manifest
    const subject = message?.subject || "";
    const uuidMatch = subject.match(
      /[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/i
    );
    const forecastUuid = uuidMatch ? uuidMatch[0] : null;
    const forecastManifest = forecastUuid ? getManifest(forecastUuid) : null;

    // Now you can use the manifest data
    const manifestName = forecastManifest?.thing?.name || "Unknown";

    const s = message?.subject.replace(uuidMatch, "");
    const s2 = s.replaceAll("-", " ");

    const confidenceText = variables?.forecast?.confidence
      ? `${(variables.forecast.confidence.toFixed(2) * 100).toFixed(0)}%`
      : null;

    //const t = forecastManifest?.thing.text ?? null;

    const t = forecastManifest?.thing?.text ?? forecastUuid?.slice(0, 4) ?? "";

    // conditionedMessage = message?.subject + " " + localeTime + " " + JSON.stringify(message?.thingData?.variables);
    conditionedMessage =
      t +
      " " +
      s2 +
      " " +
      localeTime +
      " " +
      variables?.forecast?.conditionType +
      " " +
      confidenceText +
      " " +
      variables?.forecast?.threshold;
  }

  if (message?.thingData?.variables?.prediction) {
    const prediction = message?.thingData?.variables?.prediction;

    const localeTime = new Date(prediction?.intervalEnd).toLocaleString(
      "en-US",
      {
        dateStyle: "full",
        timeStyle: "long",
      }
    );
    const variables = message?.thingData?.variables;

    // Extract UUID and get manifest
    const subject = message?.subject || "";
    const uuidMatch = subject.match(
      /[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/i
    );
    const forecastUuid = uuidMatch ? uuidMatch[0] : null;
    const forecastManifest = forecastUuid ? getManifest(forecastUuid) : null;

    // Now you can use the manifest data
    const manifestName = forecastManifest?.thing?.name || "Unknown";

    const s = message?.subject.replace(uuidMatch, "");
    const s2 = s.replaceAll("-", " ");

    //const predictionText = JSON.stringify(prediction); //prediction?.prediction?.toUpperCase();

    let predictionText;

    if ("prediction" in prediction) {
      predictionText = prediction?.prediction?.toUpperCase();
    }

    if ("distribution" in prediction) {
      const topBin = prediction.distribution.reduce((a, b) =>
        a.probability > b.probability ? a : b
      );
      predictionText = `${topBin.label.toUpperCase()} ${(
        topBin.probability * 100
      ).toFixed(1)}%`;
    }

    const testText = ""; //JSON.stringify(prediction?.intervalEnd);
    /*
    const confidenceText = variables?.forecast?.confidence
      ? `${(variables.forecast.confidence.toFixed(2) * 100).toFixed(0)}%`
      : null;
*/

    //const t = forecastManifest?.thing.text ?? null;

    const t = forecastManifest?.thing?.text ?? forecastUuid?.slice(0, 4) ?? "";

    // conditionedMessage = message?.subject + " " + localeTime + " " + JSON.stringify(message?.thingData?.variables);
    conditionedMessage =
      "PREDICTION " + t +
      " " +
      s2 +
      " Prediction for " +
      localeTime +
      " is " +
      predictionText +
      testText;
  }



if (message?.thingData?.variables?.instruction) {
  const instruction = message.thingData.variables.instruction;

  const subject = message?.subject || "";
  const uuidMatch = subject.match(
    /[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/i
  );
  const forecastUuid = uuidMatch ? uuidMatch[0] : null;
  const forecastManifest = forecastUuid ? getManifest(forecastUuid) : null;
  const t = forecastManifest?.thing?.text ?? forecastUuid?.slice(0, 4) ?? "";

  const s = message?.subject.replace(uuidMatch, "");
  const s2 = s.replaceAll("-", " ");

  const actionText = instruction?.lastAction?.toUpperCase() ?? "—";

  const worstPnL = instruction?.worstPnL != null
    ? `${instruction.worstPnL >= 0 ? "+" : ""}$${parseFloat(instruction.worstPnL).toFixed(4)}`
    : null;

  const intervalEnd = instruction?.intervalEnd
    ? new Date(instruction.intervalEnd).toLocaleTimeString()
    : null;

/*

    const localeTime = new Date(prediction?.intervalEnd).toLocaleString(
      "en-US",
      {
        dateStyle: "full",
        timeStyle: "long",
      }
    );


*/

  conditionedMessage = [
    t,
    s2,
//    actionText,
//    worstPnL ? `worst ${worstPnL}` : null,
    intervalEnd ? `ends ${intervalEnd}` : null,
instruction?.intervalEnd,
  ].filter(Boolean).join(" ");


}


  const t = new Date(message?.createdAt);
  const x = age(t);
  const ageText = humanRuntime(x);

  return (
    <>
      {/*<pre>{JSON.stringify(message?.thingData?.variables,null,2)}</pre>*/}
      {/*<pre>{JSON.stringify(message?.thingData?.variables?.condition, null,2)}</pre>*/}
      {/*      <pre>{JSON.stringify(message, null,2)}</pre>*/}
      {message && message.subject && (
        <>
          {/*          <Typography variant="subtitle1">
            <div style={style}>
              <div> {conditionedMessage}</div>
            </div>
          </Typography>
*/}

          <Typography variant="subtitle1">
            <div style={{ ...style, position: "relative" }}>
              <div
                style={{
                  paddingRight:
                    hasAlertHistory || isUnpackedAlert ? "40px" : "0",
                }}
              >
                {conditionedMessage}
              </div>

              {/* Pack/Unpack icon - positioned absolutely on right side */}
              {(hasAlertHistory || isUnpackedAlert) && onToggleAlertPack && (
                <div
                  onClick={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    // Pass the specific alertGroupKey and current unpacked state
                    onToggleAlertPack(
                      alertGroupKey,
                      isAlertUnpacked || isUnpackedAlert
                    );
                  }}
                  onTouchStart={(e) => {
                    e.stopPropagation();
                  }}
                  onTouchEnd={(e) => {
                    e.stopPropagation();
                  }}
                  onMouseDown={(e) => {
                    e.stopPropagation();
                  }}
                  onMouseUp={(e) => {
                    e.stopPropagation();
                  }}
                  style={{
                    position: "absolute",
                    top: "50%",
                    right: "10px",
                    transform: "translateY(-50%)",
                    cursor: "pointer",
                    fontSize: "20px",
                    padding: "6px",
                    userSelect: "none",
                    background: "rgba(255, 255, 255, 0.2)",
                    borderRadius: "50%",
                    width: "32px",
                    height: "32px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    transition: "background 0.2s ease",
                  }}
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.background =
                      "rgba(255, 255, 255, 0.4)")
                  }
                  onMouseLeave={(e) =>
                    (e.currentTarget.style.background =
                      "rgba(255, 255, 255, 0.2)")
                  }
                >
                  {isUnpackedAlert ? "📦" : isAlertUnpacked ? "➖" : "➕"}
                </div>
              )}
            </div>
          </Typography>

          <Typography
            variant="body2"
            style={{
              padding: "0px 10px 0px 10px",
              textAlign: "right",
              marginBottom: "10px",
            }}
          >
            {/*message.id*/}
            {/*timeText*/}
          </Typography>
        </>
      )}
    </>
  );
}
