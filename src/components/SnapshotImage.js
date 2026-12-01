import React, { useRef, useEffect, useState } from "react";
import CardContent from "@mui/material/CardContent";
import Grid from "@mui/material/Grid";
import { readToken } from "stack-js/src/util/token.js";

const SnapshotImage = ({
  signal,
  token,
  overlayText = "Your Text Here",
  showError = false,
}) => {
  const canvasRef = useRef(null);
  const [imageLoadError, setImageLoadError] = useState(false);

  // const tokenObj = readToken(token);
  const imageSrc = signal?.id;
  const imageUri = `https://stackr.ca/images/${imageSrc}.png`;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    const image = new Image();

    // Set up authenticated fetch for the image
    image.onerror = () => {
      console.error("Failed to load image:", imageUri);
      setImageLoadError(true);
    };

    image.onload = () => {
      try {
        // Set canvas dimensions to match image
        canvas.width = image.width;
        canvas.height = image.height;

        // Draw the original image
        ctx.drawImage(image, 0, 0);

        // Text styling
        ctx.font = "48px Arial";
        ctx.fillStyle = "white";
        ctx.strokeStyle = "black";
        ctx.lineWidth = 2;

        // Position text (centered)
        const textX = canvas.width / 2;
        const textY = canvas.height / 2;

        // Add text with outline
        ctx.textAlign = "left";
        ctx.textBaseline = "bottom";
        //        ctx.strokeText(overlayText, textX, textY);
        //        ctx.fillText(overlayText, textX, textY);
        ctx.strokeText(overlayText, 5, canvas.height - 5); // Bottom left with 5px offset

        ctx.fillText(overlayText, 5, canvas.height - 5); // Bottom left with 5px offset
      } catch (drawError) {
        console.error("Error drawing on canvas:", drawError);
      }
    };

    // Fetch image with authentication
    fetch(imageUri, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`, // Adjust token format if needed
        "Content-Type": "image/png",
      },
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error("Network response was not ok");
        }
        return response.blob();
      })
      .then((blob) => {
        image.src = URL.createObjectURL(blob);
      })
      .catch((error) => {
        console.warn("Error fetching authenticated image:", error);
        setImageLoadError(true);
      });
  }, [imageUri, overlayText, token]);

  if (imageLoadError && showError) {
    return (
      <CardContent>
        <Grid container alignItems="center" spacing={4}>
          <Grid item xs={12}>
            <div style={{ color: "red" }}>
              Failed to load authenticated image. Check token and network.
            </div>
          </Grid>
        </Grid>
      </CardContent>
    );
  }

  if (imageLoadError && !showError) {
    return <></>;
  }

  return (
    <CardContent>
      <Grid container alignItems="center" spacing={4}>
        <Grid item xs={12} sm={7}>
          <canvas
            ref={canvasRef}
            style={{
              maxWidth: "100%",
              height: "auto",
              //              border: '1px solid red'
            }}
          />
        </Grid>
      </Grid>
    </CardContent>
  );
};

export default SnapshotImage;
