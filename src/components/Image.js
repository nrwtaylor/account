import React, { useEffect, useState } from "react";
import HistoryChart from "./HistoryChart";

const Image = ({
  token,
  imageUri,
  chartUri,
  timestep,
  maxAgeDays,
  unit,
  onClose,
  show,
}) => {
  const [imageSrc, setImageSrc] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    // Only fetch image if imageUri is provided
    if (!imageUri) return;

    const fetchImage = async () => {
      try {
        // Append a cache-busting query parameter
        const cacheBuster = new Date().getTime();
        const urlWithCacheBuster = `${imageUri}?_=${cacheBuster}`;

        const response = await fetch(urlWithCacheBuster, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (response.ok) {
          const blob = await response.blob();
          const url = URL.createObjectURL(blob);
          setImageSrc(url);
        } else {
          console.error("Failed to fetch image:", response.statusText);
        }
      } catch (error) {
        console.error("Error fetching image:", error);
      }
      setLoading(false);
    };

    fetchImage();
  }, [token, imageUri]);

  if (show == "chart") {
/*
    const match = chartUri.match(/^([0-9a-f-]{36})-snapshot-(.+)-([^-]+)$/);
    if (match) {
      const signalId = match[1];
      const collection = match[2];
      const itemKey = match[3];
*/

const match = chartUri.match(/^([0-9a-f-]{36})-snapshot-(.+)$/);
if (match) {
  const [, signalId, rest] = match;
  
  // Check if there's a collection-itemKey or just itemKey
  const parts = rest.split("-");
  const hasCollection = parts.length > 1;
  const collection = hasCollection ? parts.slice(0, -1).join("-") : "Sensors";
  const itemKey = hasCollection ? parts[parts.length - 1] : rest;



      return (
        <>
          <HistoryChart
            signalId={signalId}
            collection={collection}
            itemKey={itemKey}
            timestep={timestep}
            maxAgeDays={maxAgeDays}
            unit={unit}
            onClose={onClose}
          />
        </>
      );
    }

  // show was 'chart' but regex failed - don't fall through to image
  console.error("chartUri did not match expected format:", chartUri);
  return <p>Invalid chart URI {chartUri}</p>;

  }

  // Otherwise, render the image
  return (
    <>
      {imageSrc ? (<>
{/*        <img
          src={imageSrc}
          alt="Fetched from server"
          style={{ width: "100%", height: "auto" }}
        />
*/}
</>
      ) : (
        loading && <p>Loading image...</p>
      )}
    </>
  );
};

export default Image;
