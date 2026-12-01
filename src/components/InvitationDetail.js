import React from "react";
import Container from "@mui/material/Container";
import Grid from "@mui/material/Grid";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Card from "@mui/material/Card";
import CardMedia from "@mui/material/CardMedia";
import Divider from "@mui/material/Divider";
import SubscribeButton from "./SubscribeButton";

function InvitationDetail({ strategy, product, isNewCustomer }) {
  // Get real stats from product
  const stats = product?.stats;
  const capacity = parseInt(strategy?.data?.subscriberCapacity || "0");
  const currentSubs = stats?.currentSubscribers || 0;
  const spotsAvailable = capacity - currentSubs;
  

  // Check if we have stats to display
  const hasStats = stats && stats.signalCount && stats.lastEventRelative;

  const makeIdentifier = (item) => {
    const itemId = item.itemId || item.id;
    if (!item?.name || !itemId) return null;
    return `${item.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${itemId.substring(0, 4).toLowerCase()}`;
  };

  return (
    <Container maxWidth="md" sx={{ py: 6 }}>
      <Grid container spacing={4}>
        {/* Hero Image */}
        <Grid item xs={12}>
          <Card elevation={3}>
            <CardMedia
              component="img"
              image={`https://stackr.ca/images/${makeIdentifier(strategy)}.png`}
              alt={strategy?.data?.name}
              sx={{
                width: "100%",
                maxHeight: 400,
                objectFit: "cover",
              }}
            />
          </Card>
        </Grid>

        {/* Title & Description */}
        <Grid item xs={12}>
          <Typography variant="h3" gutterBottom>
            {strategy?.data?.name}
          </Typography>
          


{strategy?.data?.tagline && (
  <Typography variant="h6" color="primary" gutterBottom>
    {strategy.data.tagline}
  </Typography>
)}

          <Typography variant="h6" color="text.secondary" paragraph>
            {strategy?.data?.description}
          </Typography>

          {/* Holdings/Tags */}
          {strategy?.data?.holdings && (
            <Box sx={{ my: 3 }}>
              {strategy.data.holdings.split(' ').map((word, index) => (
                <Box
                  key={index}
                  sx={{
                    borderRadius: 1,
                    p: 1,
                    display: "inline-block",
                    backgroundColor: "#fbe3ad",
                    mr: 1,
                    mb: 1,
                  }}
                >
                  <Typography variant="body2" color="textSecondary">
                    {word}
                  </Typography>
                </Box>
              ))}
            </Box>
          )}
        </Grid>

        {/* Activity Indicators (real stats) */}
        {hasStats && (
          <Grid item xs={12}>
            <Card sx={{ p: 3, bgcolor: "background.default" }}>
              <Grid container spacing={2}>
                <Grid item xs={12} sm={4}>
                  <Typography variant="caption" color="text.secondary">
                    MONITORING
                  </Typography>
                  <Typography variant="h6">
                    {stats.signalCount} sources
                  </Typography>
                </Grid>
                <Grid item xs={12} sm={4}>
                  <Typography variant="caption" color="text.secondary">
                    LAST ALERT
                  </Typography>
                  <Typography variant="h6">
                    {stats.lastEventRelative}
                  </Typography>
                </Grid>
                {capacity > 0 && (
                  <Grid item xs={12} sm={4}>
                    <Typography variant="caption" color="text.secondary">
                      SPOTS AVAILABLE
                    </Typography>
                    <Typography variant="h6" color="primary.main">
                      {spotsAvailable} left
                    </Typography>
                  </Grid>
                )}
              </Grid>
            </Card>
          </Grid>
        )}

        {/* Subscribe CTA */}
        <Grid item xs={12}>
          <Box sx={{ textAlign: "center", py: 4 }}>
            <SubscribeButton
              size="large"
              variant="contained"
              item={strategy}
              sx={{ minWidth: 250 }}
            />

{(() => {
  const newOffer = isNewCustomer ? strategy?.data?.newOffer : null;
  const existingOffer = strategy?.data?.existingOffer;
  const offer = strategy?.data?.offer;
  const hasOffer = newOffer || existingOffer || offer;
  if (!hasOffer) return null;

  return (
    <Box sx={{ mt: 2, p: 1.5, bgcolor: "rgba(255, 183, 0, 0.15)", borderRadius: 1, border: "1px solid rgba(255, 183, 0, 0.5)", display: "inline-block" }}>
      {offer && <Typography variant="caption" sx={{ color: "#333", display: "block" }}>🎁 {offer}</Typography>}
      {newOffer && <Typography variant="caption" sx={{ color: "#333", display: "block" }}>🎁 {newOffer}</Typography>}
      {existingOffer && <Typography variant="caption" sx={{ color: "#333", display: "block" }}>🎁 Existing subscribers: {existingOffer}</Typography>}
    </Box>
  );
})()}

          </Box>
        </Grid>

        <Grid item xs={12}>
          <Divider />
        </Grid>

        {/* Performance/Additional Info */}
        {strategy?.data?.performance && (
          <Grid item xs={12}>
            <Typography variant="h5" gutterBottom>
              What You'll Get
            </Typography>
            <Typography variant="body1" color="text.secondary">
              {strategy.data.performance}
            </Typography>
          </Grid>
        )}
      </Grid>
    </Container>
  );
}

export default InvitationDetail;
