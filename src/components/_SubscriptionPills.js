import React from "react";
import { Box, Chip } from "@mui/material";
import { useStripe } from "util/StripeContext";

function slugify(name) {
  return name.toLowerCase().replace(/\s+/g, "-");
}

export default function SubscriptionPills({ subscriptions }) {
  const { userSubscriptions, products } = useStripe();

  if (!subscriptions?.length || !products?.length) return null;

  // Find products connected to this thing
  const connectedProducts = products.filter(p => subscriptions.includes(p.itemId));

  // Split into active and inactive
  const activeProductIds = new Set((userSubscriptions ?? []).map(s => s.productId));

  const activePills = connectedProducts.filter(p => activeProductIds.has(p.productId));

  if (!activePills.length) return null;

  return (
    <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mb: 2 }}>
      {activePills.map(p => (
        <Chip
          key={p.itemId}
          label={p.name}
          component="a"
          href={`/subscriptions/${slugify(p.name)}-${p.itemId.slice(0, 4)}`}
          clickable
          size="small"
          sx={{ fontWeight: 500 }}
        />
      ))}
    </Box>
  );
}
