import React from "react";
import Card from "@mui/material/Card";
import CardMedia from "@mui/material/CardMedia";
import CardContent from "@mui/material/CardContent";
import Typography from "@mui/material/Typography";
import Box from "@mui/material/Box";
import { useRouter } from "next/router";
import SubscribeButton from "./SubscribeButton";

function InviteCard({ item, isNewCustomer }) {
  const router = useRouter();

  const makeIdentifier = (item) => {
    const itemId = item.itemId || item.id;
    if (!item?.name || !itemId) return null;
    return `${item.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${itemId.substring(0, 4).toLowerCase()}`;
  };

  const handleCardClick = () => {
    const slug = makeIdentifier(item);
    if (slug) router.push(`/${slug}`);
  };

  // Calculate spots available from real stats
  const stats = item?.stats;
  const capacity = parseInt(item?.data?.subscriberCapacity || "0");
  const currentSubs = stats?.currentSubscribers || 0;
 // const spotsAvailable = capacity - currentSubs;
const spotsAvailable = Math.max(0, capacity - currentSubs);  


  // Check if we have stats to display
  const hasStats = stats && stats.signalCount && stats.lastEventRelative;

return (
  <>
    <Card 
      onClick={handleCardClick}
      sx={{ 
        cursor: "pointer",
        display: "flex",
        flexDirection: "column",
        height: 450,
        width: "100%",
      }}
    >


<Box sx={{ height: 200, flexShrink: 0, bgcolor: "#f0f0f0", position: "relative", display: "flex", alignItems: "center", justifyContent: "center" }}>
  <CardMedia
    component="img"
    height="200"
    image={`https://stackr.ca/images/${makeIdentifier(item)}.png`}
    alt={item?.data?.name}
    onError={(e) => { e.target.parentElement.style.backgroundColor = "#e0e0e0"; e.target.style.display = "none"; }}
    sx={{ objectFit: "cover", flexShrink: 0, width: "100%" }}
  />
  {(() => {

const newOffer = isNewCustomer ? item?.data?.newOffer : null;
const existingOffer = item?.data?.existingOffer;
const offer = item?.data?.offer;

    const hasOffer = newOffer || existingOffer || offer;


    if (!hasOffer) return null;
    return (
      <Box sx={{ position: "absolute", bottom: 0, left: 0, right: 0, p: 1, bgcolor: "rgba(255, 183, 0, 0.85)", backdropFilter: "blur(4px)" }}>
        {offer && <Typography variant="caption" sx={{ color: "#fff", display: "block" }}>🎁 {offer}</Typography>}
        {newOffer && <Typography variant="caption" sx={{ color: "#fff", display: "block" }}>🎁 {newOffer}</Typography>}
        {existingOffer && <Typography variant="caption" sx={{ color: "#fff", display: "block" }}>🎁 Existing: {existingOffer}</Typography>}
      </Box>
    );
  })()}
</Box>

      <CardContent sx={{ 
        display: "flex", 
        flexDirection: "column", 
        flexGrow: 1,
        p: 2,
        overflow: "hidden",
      }}>
        <Typography variant="h6" gutterBottom noWrap>
          {item?.data?.name}
        </Typography>
        
        <Typography 
          variant="body2" 
          color="text.secondary" 
          sx={{ 
            mb: 2,
            height: 48,
            overflow: "hidden",
            textOverflow: "ellipsis",
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
          }}
        >
          {item?.data?.tagline ?? item?.data?.description}
        </Typography>

        <Box sx={{ mb: 2, height: 36 }}>
          {hasStats && (
            <>
              <Typography variant="caption" color="text.secondary" display="block" noWrap>
                Monitoring {stats.signalCount} sources • Last alert {stats.lastEventRelative}
              </Typography>
              {capacity > 0 && (
                <Typography variant="caption" color="primary" display="block" sx={{ mt: 0.5 }}>
                  {spotsAvailable} {spotsAvailable === 1 ? "spot" : "spots"} available
                </Typography>
              )}
            </>
          )}
        </Box>

        <Box sx={{ mt: "auto" }}>
          <SubscribeButton fullWidth variant="contained" item={item} />
        </Box>
      </CardContent>
    </Card>

  </>
);

}

export default InviteCard;
