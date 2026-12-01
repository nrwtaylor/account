import React, { useRef, useState, useEffect } from "react";
import ExpanderCollapser from "components/ExpanderCollapser";

import SnapshotImage from "components/SnapshotImage";

import { zuluTime } from "stack-js/src/util/time";

import NowDataView from "components/NowDataView";
import { useSnapshot, SnapshotProvider } from "./../util/SnapshotContext"; // Get data from context instead

export default function NowBug(props) {
  const { signal, token, userSubscription } = props;

  const snapshotContext = useSnapshot(signal?.id, signal);

  // Access the snapshot from context
  const snapshot = snapshotContext.snapshot;
  const collatedSnapshot = snapshotContext.collatedSnapshot;
  const snapshotKeys = snapshot ? Object.keys(snapshot) : [];

  const recognizedKeys = [...snapshotKeys];

  const hasNowData = [
"INTERVAL",
"upAsk", // picks up polymarket snapshots
    "temp", // picks up KNYC
    "pres",
    "humidity",
    "temperature",
    "ping",
    "transducers",
    "alarms",
    "pressure",
    "XAG",
    "XAU",
    "XPT",
    "XPD",
    "HG",
    "BTC",
    "ETH",
  ].some((item) => recognizedKeys.includes(item));


  function formatDateFromZuluToPST(isoString) {
    try {
      // Validate input
      if (!isoString || typeof isoString !== "string") {
        return "Invalid date";
      }

      // Create a Date object from the ISO string (which is in UTC)
      const utcDate = new Date(isoString);

      // Convert to PST
      // Note: This uses the system's local timezone settings
      // For explicit PST, use the 'America/Los_Angeles' timezone
      const options = {
        timeZone: "America/Los_Angeles",
        day: "2-digit",
        month: "long",
        year: "numeric",
      };

      // Use toLocaleDateString with PST-specific options
      return utcDate.toLocaleDateString("en-GB", options);
    } catch (error) {
      console.error("Date formatting error:", error);
      return "Invalid date";
    }
  }

  function formatDateFromZuluToPSTDetailed(isoString) {
    try {
      const utcDate = new Date(isoString);
      const formatter = new Intl.DateTimeFormat("en-GB", {
        timeZone: "America/Los_Angeles",
        day: "2-digit",
        month: "long",
        year: "numeric",
      });

      const dateString = formatter.format(utcDate);
      const timeString = utcDate.toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      });

      return `${dateString} ${timeString}`;
    } catch (error) {
      console.error("Date formatting error:", error);
      return "Invalid date";
    }
  }

  return (
    <>
      {/*{JSON.stringify(snapshot, null, 2)}*/}
      {!hasNowData && (
        <SnapshotImage
signal={signal}
          token={props?.token}
          overlayText={formatDateFromZuluToPSTDetailed(zuluTime())}
        />
      )}

      {hasNowData && (
        <>
          <NowDataView
            signal={signal}
            collections={recognizedKeys}
            userSubscription={userSubscription}
          />
        </>
      )}

    </>
  );
}
