import React from "react";
import { Box } from "@mui/material";
import { useStripe } from "util/StripeContext";
import Link from "next/link";

function slugify(name) {
  return name.toLowerCase().replace(/\s+/g, "-");
}

export default function SubscriptionPills({ subscriptions }) {
  const { userSubscriptions, products } = useStripe();

  if (!subscriptions?.length || !products?.length) return null;

  const connectedProducts = products.filter(p => subscriptions.includes(p.itemId));
  const activeProductIds = new Set((userSubscriptions ?? []).map(s => s.productId));
  const activePills = connectedProducts.filter(p => activeProductIds.has(p.productId));

  if (!activePills.length) return null;

  return (
    <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mb: 2, px: { xs: 0.3, sm: 2 } }}>
      {activePills.map(p => (
        <Box
          key={p.itemId}
          component={Link}
          href={`/${slugify(p.name)}-${p.itemId.slice(0, 4)}`}
          sx={{
            display: "inline-block",
            padding: "6px 14px",
            borderRadius: "10px",
            border: "1.5px solid #1a6fa8",
            color: "#1a5f8a !important",
            textDecoration: "none !important",
            lineHeight: 1.3,
            background: "transparent",
            transition: "background 0.18s ease, color 0.18s ease, box-shadow 0.18s ease",
            "&:hover": {
              background: "#1a6fa8",
              color: "white !important",
              boxShadow: "0 2px 10px rgba(26, 111, 168, 0.3)",
              textDecoration: "none !important",
            },
          }}
        >
          {p.name}
        </Box>
      ))}
    </Box>
  );
}
