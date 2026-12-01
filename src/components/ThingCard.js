import React, { useState, useEffect } from "react";
import { v4 as uuidv4 } from "uuid";
import { Card, Box, Skeleton, Tooltip, useMediaQuery, useTheme } from "@mui/material";
import InfoIcon from "@mui/icons-material/Info";

import { useRouter } from "next/router";

import Image from "./Image";

import { zuluTime, humanIsoAge } from "stack-js/src/util/time";
import { getWebJson, getThing, createThing } from "stack-js/src/util/database";

import ThingRender from "components/ThingRender";

import { useLiveData } from "util/LiveDataContext";
import { useManifests } from "./../util/ManifestsContext";

const { jwtDecode } = require("jwt-decode");

const apiPrefix = process.env.NEXT_PUBLIC_STACK_AUTH_DOMAIN;

function readToken(jwtToken) {
  if (jwtToken == null) {
    return {
      id: null,
      refreshedAt: null,
      expiresAt: null,
      isValidToken: false,
    };
  }

  const t = jwtDecode(jwtToken);
  return {
    id: t.id,
    refreshedAt: t.iat,
    expiresAt: t.exp,
  };
}

function ThingCard(props) {
  const {
    signal,
    agentInput,
    liveDataInterval,
    customer,
    product,
    userSubscription,
  } = props;
  const router = useRouter();
  const theme = useTheme();
  const matchesSM = useMediaQuery(theme.breakpoints.down("sm"));

  const { isTabVisible } = useLiveData(); // Get from context

  const { fetchManifest, getManifest, loadingStates } = useManifests(
    signal?.id
  );
  const manifest = getManifest(signal?.id);
  const loadingManifest = loadingStates[signal?.id] ?? false;

  console.log("ThingCard manifest check", signal?.id?.slice(0, 4), {
    manifest: !!manifest,
    manifestText: manifest?.thing?.text,
    loadingManifest,
    hasAssociations: manifest?.thing?.associations?.length,
  });

  useEffect(() => {
    if (!signal?.id || !signal?.token) return;
    fetchManifest(signal.id, signal.token);
  }, [signal?.id, signal?.token]);

  // Association manifests
  useEffect(() => {
    if (!manifest?.thing?.associations) return;
    manifest.thing.associations.forEach((uuid) => {
      fetchManifest(uuid, signal.token);
    });
  }, [manifest]);

  // Build associationManifests object from context
  const associationManifests = {};

  if (manifest?.thing?.associations) {
    manifest.thing.associations.forEach((uuid) => {
      associationManifests[uuid] = getManifest(uuid);
    });
  }

  console.log(
    "ThingCard associationManifests",
    Object.entries(associationManifests).map(
      ([k, v]) => `${k.slice(0, 4)}: ${!!v}`
    )
  );

  // Basic validation
  if (!signal?.id) {
    console.error("ThingCard: No signal ID provided");
    return (
      <>
        <pre>No signal ID provided</pre>
      </>
    );
  }

  // Handle special render modes
  if (agentInput?.flavour === "text") {
    return "OK";
  }

  if (agentInput?.onlyImage) {
    return (
      <>
{/*
dynamicImage {JSON.stringify(product?.data?.dynamicImage, null, 2)}
dynamicChart {JSON.stringify(product?.data?.dynamicChart, null, 2)}
dynamicShow {JSON.stringify(product?.data?.dynamicShow, null, 2)}
*/}
{/*
        <Image
          token={signal?.token}
          imageUri={`https://stackr.ca/images/${signal.id}.png`}
          chartUri={product?.data?.dynamicChart}
          show={product?.data?.dynamicShow}
        />
*/}
<Image
  token={signal?.token}
  imageUri={product?.data?.dynamicImage || `https://stackr.ca/images/${signal.id}.png`}
  chartUri={product?.data?.dynamicChart}
  show={product?.data?.dynamicShow}
/>
      </>
    );
  }

  // Show loading state while fetching manifest
  if (loadingManifest) {
    return (
      <Card elevation={0}>
        <Box sx={{ width: "100%", padding: "20px" }}>
          <Skeleton
            variant="rectangular"
            width="100%"
            height="100px"
            animation="wave"
            sx={{ bgcolor: "grey.300", marginBottom: "10px" }}
          />
          <Skeleton
            variant="text"
            width="60%"
            animation="wave"
            sx={{ bgcolor: "grey.300" }}
          />
        </Box>
      </Card>
    );
  }

  // Determine which signals to render
  const signalsToRender = [];

  if (manifest && manifest.thing && manifest.thing.associations) {
    // If manifest exists, render all associations
    console.log(
      "ThingCard: Rendering associations",
      manifest.thing.associations
    );

    manifest.thing.associations.forEach((uuid) => {
      signalsToRender.push({
        id: uuid,
        token: signal.token, // Use the same token for all associations
      });
    });
  } else {
    // No manifest or no associations, render just the main signal
    console.log("ThingCard: Rendering single signal", signal.id);
    signalsToRender.push(signal);
  }

  return (
    <>
      {/*ThingCard*/}
      <Card elevation={0}>
        {/* Display manifest info if available */}
        {manifest && manifest.thing && (
          <Box
            sx={{
              padding: "16px",
              backgroundColor: "#f5f5f5",
              marginBottom: "16px",
            }}
          >
            {manifest.thing.text && (
              <div
                style={{
                  fontSize: "14px",
                  fontWeight: "600",
                  marginBottom: "8px",
                }}
              >
                {manifest.thing.text}
              </div>
            )}
            {manifest.thing.agents && (
              <div style={{ fontSize: "12px", color: "#666" }}>
                Agents: {manifest.thing.agents.join(", ")}
              </div>
            )}
            {manifest.thing.associations && (
              <div style={{ fontSize: "12px", color: "#666" }}>
                {manifest.thing.associations.length} association(s)
              </div>
            )}
          </Box>
        )}
        {/* Render ThingRender for each signal */}

        {signalsToRender.map((signalToRender, index) => {
          // Get the manifest for this specific association
          const associationManifest =
            associationManifests[signalToRender.id] || null;

          return (
            <Box
              key={signalToRender.id}
              sx={{
                marginBottom: index < signalsToRender.length - 1 ? "8px" : "0",
                paddingBottom:
                  index < signalsToRender.length - 1 ? "0px" : "0",
                borderBottom:
                  index < signalsToRender.length - 1
                    ? "1px solid #e0e0e0"
                    : "none",
              }}
            >

              {/* Optional: Show which signal is being rendered */}
              {signalsToRender.length > 1 && (

<div
  style={{
    fontSize: "11px",
    color: "#999",
    marginTop: "16px",
    marginBottom: "16px",
    marginLeft: "12px",
    display: "flex",
    alignItems: "center",
    gap: "6px",
  }}
>
  {associationManifest?.thing?.text && (() => {
    const tokens = associationManifest.thing.text.split(" ");
    const firstToken = tokens[0];
    const label = tokens.slice(1).join(" ");
    return (
      <>
        {label && (
          <span style={{ color: "#333", fontWeight: "700", fontSize: "13px", fontFamily: "sans-serif" }}>
            {label}
          </span>
        )}
        <Tooltip title={`${signalToRender.id} — ${firstToken}`} arrow>
          <InfoIcon style={{ color: "#757575", cursor: "default", fontSize: "16px" }} />
        </Tooltip>
      </>
    );
  })()}
</div>

              )}
              <ThingRender
                token={signalToRender.token}
                signal={signalToRender}
                manifest={associationManifest}
                liveDataInterval={liveDataInterval}
                isTabVisible={isTabVisible}
                hasMoreThanOne={signalsToRender.length > 1}
                userSubscription={userSubscription}
              />

            </Box>
          );
        })}

        {/* Show error if manifest fetch failed but continue rendering */}
      </Card>

    </>
  );
}

export default ThingCard;
