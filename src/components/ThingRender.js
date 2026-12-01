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

  const snapshotContext = useSnapshot(signal?.id, signal);

  useEffect(() => {
    console.log("ThingRender MOUNTED");
    return () => console.log("ThingRender UNMOUNTED");
  }, []);

  useEffect(() => {
    if (signal?.id && signal?.token) {
      snapshotContext.initializeSignal();
      snapshotContext.fetchSnapshot(signal);
      snapshotContext.fetchThing(signal);
      messagesContext.initializeSignal();
      messagesContext.fetchSnapshot(signal, 0);
      messagesContext.fetchThing(signal);
    }
  }, [signal?.id, signal?.token]); // ← only depend on signal identity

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
