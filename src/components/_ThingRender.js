import React, { useState, useEffect } from "react";

import ThingList from "components/ThingList";
import NowDataView from "components/NowDataView";

import { useMessages, MessagesProvider } from "./../util/MessagesContext"; // Get data from context instead
import { useSnapshot, SnapshotProvider } from "./../util/SnapshotContext"; 


function ThingRender(props) {
  const {
    token,
    signal,
    manifest,
    liveDataInterval,
    hasMoreThanOne,
    userSubscription,
  } = props;
  const messagesContext = useMessages(signal?.id, signal);

  // Access the snapshot from context
/*  
const snapshot = messagesContext.snapshot;
  const collatedSnapshot = messagesContext.collatedSnapshot;
  const snapshotKeys = snapshot ? Object.keys(snapshot) : [];

  const recognizedKeys = [...snapshotKeys];
*/

//  const { signal, token, userSubscription } = props;

  const snapshotContext = useSnapshot(signal?.id, signal);

  // Access the snapshot from context
  const snapshot = snapshotContext.snapshot;
  const collatedSnapshot = snapshotContext.collatedSnapshot;
  const snapshotKeys = snapshot ? Object.keys(snapshot) : [];

  const recognizedKeys = [...snapshotKeys];

useEffect(() => {
  if (signal?.id && signal?.token && !messagesContext.collatedSnapshot) {
    // Only initialize if we don't have data yet
    messagesContext.initializeSignal();
    messagesContext.fetchSnapshot(signal, 0);
    messagesContext.fetchThing(signal);
  }
  
  if (signal?.id && signal?.token && !snapshotContext.collatedSnapshot) {
    snapshotContext.initializeSignal();
    snapshotContext.fetchSnapshot(signal, 0);
    snapshotContext.fetchThing(signal);
  }
}, [signal?.id, signal?.token, messagesContext, snapshotContext]);

/*
  useEffect(() => {
    if (signal?.id && signal?.token) {
      messagesContext.initializeSignal();
      messagesContext.fetchSnapshot(signal, 0);
      messagesContext.fetchThing(signal);

      snapshotContext.initializeSignal();
      snapshotContext.fetchSnapshot(signal, 0);
      snapshotContext.fetchThing(signal);

    }
  }, [signal?.id, signal?.token]);
*/
  const hasNowData = [
    "humidity",
    "temperature",
    "ping",
    "transducers",
    "alarms",
    "pressure",
    "xag",
    "xau",
    "btc",
  ].some((item) => recognizedKeys.includes(item));

  return (
    <>
      <ThingList
        token={token}
        signal={signal}
        name={"events"}
        showPrior={false}
        hasMoreThanOne={hasMoreThanOne}
        userSubscription={userSubscription}
      />
    </>
  );

}

export default ThingRender;
