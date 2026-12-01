import React, { useState, useEffect } from "react";
import ThingList from "components/ThingList";
import MessageCards from "components/MessageCards";
import NowDataView from "components/NowDataView";
import { useMessages, MessagesProvider } from "./../util/MessagesContext";
import { useManifests } from "./../util/ManifestsContext";

import LoadingIndicator from "./LoadingIndicator";

function SubscriptionRender(props) {
  const {
    token,
    signal,
    manifest: propManifest,
    liveDataInterval,
    hasMoreThanOne,
    userSubscription,
    agentInput,
    customerData,
    product,
  } = props;

  const { manifests, fetchManifest, loadingStates } = useManifests(signal?.id);

  // Derive manifest from props or context
  const manifest = propManifest || manifests[signal?.id];
  const loadingManifest = loadingStates[signal?.id] || false;

  // Fetch main manifest if needed
  useEffect(() => {
    if (!signal?.id || !signal?.token) {
      return;
    }

    // Skip if we have it from props or already cached
    if (propManifest || signal.id in manifests) {
      return;
    }

    // Fetch it
    console.log("SubscriptionRender: Fetching manifest for", signal.id);
    fetchManifest(signal.id, signal.token);
  }, [signal?.id, signal?.token, propManifest, fetchManifest]);

  // Fetch association manifests if needed
  useEffect(() => {
    if (!manifest?.thing?.associations || manifest.thing.associations.length === 0) {
      return;
    }

    console.log(
      "SubscriptionRender: Fetching manifests for associations",
      manifest.thing.associations
    );

    // Fetch each association via context
    manifest.thing.associations.forEach(uuid => {
      if (!(uuid in manifests)) {
        fetchManifest(uuid, signal.token);
      }
    });
  }, [manifest?.thing?.associations, signal?.token, fetchManifest]);

  // Create enhanced signal with manifest
  const enhancedSignal = {
    ...signal,
    manifest: manifest,
  };

  const messagesContext = useMessages(enhancedSignal?.id, enhancedSignal);

  const snapshot = messagesContext.snapshot;
  const collatedSnapshot = messagesContext.collatedSnapshot;
  const snapshotKeys = snapshot ? Object.keys(snapshot) : [];

  const recognizedKeys = [...snapshotKeys];

  useEffect(() => {
    if (enhancedSignal?.id && enhancedSignal?.token && !loadingManifest) {
      messagesContext.initializeSignal();
      messagesContext.fetchSnapshot(enhancedSignal, 0);
      messagesContext.fetchThing(enhancedSignal);
    }
  }, [enhancedSignal?.id, enhancedSignal?.token, loadingManifest, manifest]);

  const hasNowData = [
    "humidity",
    "temperature",
    "ping",
    "transducers",
    "alarms",
    "pressure",
  ].some((item) => recognizedKeys.includes(item));

  if (loadingManifest) {
    return <LoadingIndicator minHeight="60px" />;
  }

  return (
    <>
      {false && (
        <>
          SubscriptionRender propManifest{" "}
          <pre>{JSON.stringify(propManifest, null, 2)}</pre>
          SubscriptionRender enhancedSignal{" "}
          <pre>{JSON.stringify(enhancedSignal, null, 2)}</pre>
        </>
      )}
      <MessageCards
        signal={enhancedSignal}
        name={"events"}
        token={token}
        broadcast="room"
        showPrior={false}
        showLastPrior={3}
        hasMoreThanOne={hasMoreThanOne}
        userSubscription={userSubscription}
        agentInput={agentInput}
        liveDataInterval={liveDataInterval}
        customerData={customerData}
        product={product}
      />
    </>
  );
}

export default SubscriptionRender;
