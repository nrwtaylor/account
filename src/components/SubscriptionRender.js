import React, { useState, useEffect, useRef } from "react";
import ThingList from "components/ThingList";
import MessageCards from "components/MessageCards";
import NowDataView from "components/NowDataView";
import { useMessages, MessagesProvider } from "./../util/MessagesContext";

import { useManifests } from "./../util/ManifestsContext";

import { getWebJson } from "stack-js/src/util/database";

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
debugMode,
  } = props;


const { getTokenForId, fetchManifest, getManifest, loadingStates, loading: loadingManifest } = useManifests(signal?.id);

const manifest = getManifest(signal?.id);

useEffect(() => {
  console.log("SubscriptionRender signal", signal?.id?.slice(0,4), signal?.token?.slice(0,8), loadingManifest);
}, [signal?.id, signal?.token, loadingManifest]);

useEffect(() => {
  if (!signal?.id || !signal?.token) return;
  if (propManifest) return; // if passed via props, skip
  fetchManifest(signal.id, signal.token);
}, [signal?.id, signal?.token]);
/*
useEffect(() => {
  if (!manifest?.thing?.associations) return;
  manifest.thing.associations.forEach(uuid => {
    fetchManifest(uuid, signal.token);
  });
}, [manifest]);
*/

useEffect(() => {
  if (!manifest?.thing?.associations) return;
  console.log("SubscriptionRender: fetching association manifests", 
    manifest.thing.associations.map(uuid => uuid.slice(0,4)),
    "token available:", !!signal.token
  );
  manifest.thing.associations.forEach(uuid => {
    const associationToken = getTokenForId(uuid) || signal.token;
    console.log("SubscriptionRender: association token for", uuid.slice(0,4), !!associationToken);
    fetchManifest(uuid, associationToken);
  });
}, [manifest]);


/*
  // Fetch manifest on mount
  useEffect(() => {
    const localFetchManifest = async () => {
      if (!signal?.id || !signal?.token) {
        setLoadingManifest(false);
        return;
      }

      // If manifest provided via props, use it
      if (propManifest) {
        setManifest(propManifest);
        setLoadingManifest(false);
        return;
      }

      try {
        const url = `https://stackr.ca/snapshot/${signal.id}/manifest.json`;
        console.log("SubscriptionRender: Fetching manifest from", url);

        const result = await getWebJson(url, signal.token);

        if (result && result.thing) {
          console.log("SubscriptionRender: Manifest loaded", result);
          setManifest(result);
        } else {
          console.log("SubscriptionRender: No manifest found");
          setManifest(null);
        }
      } catch (error) {
        console.error("SubscriptionRender: Error fetching manifest", error);
        setManifest(null);
      } finally {
        setLoadingManifest(false);
      }
    };

    localFetchManifest();
  }, [signal?.id, signal?.token, propManifest]);
*/
  // Create enhanced signal with manifest
  const enhancedSignal = {
    ...signal,
    manifest: manifest,
    agentInput: agentInput
  };

  const messagesContext = useMessages(enhancedSignal?.id, enhancedSignal);

  const snapshot = messagesContext.snapshot;
  const collatedSnapshot = messagesContext.collatedSnapshot;
  const snapshotKeys = snapshot ? Object.keys(snapshot) : [];

  const recognizedKeys = [...snapshotKeys];



const hasFetchedRef = useRef(false);
const hasFetchedWithManifestRef = useRef(false);

useEffect(() => {
  if (!enhancedSignal?.id || !enhancedSignal?.token) return;
  if (loadingManifest) return;

  // First fetch - always do this immediately
  if (!hasFetchedRef.current) {
    hasFetchedRef.current = true;
    messagesContext.fetchSnapshot(enhancedSignal, 0);
    messagesContext.fetchThing(enhancedSignal);
    return;
  }

  // If manifest just arrived and we haven't fetched with it yet, refetch
  if (manifest && !hasFetchedWithManifestRef.current) {
    hasFetchedWithManifestRef.current = true;
    messagesContext.fetchSnapshot(enhancedSignal, 0);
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
       showPrior={true}
  onMessageBugReport={() => {}}
        hasMoreThanOne={hasMoreThanOne}
        userSubscription={userSubscription}
        agentInput={agentInput}
        liveDataInterval={liveDataInterval}
        customerData={customerData}
        product={product}
debugMode={debugMode}
      />
    </>
  );
}

export default SubscriptionRender;


// Need to consider how agentInput and the individual parameters for MessageCards interrelate and interfere.
