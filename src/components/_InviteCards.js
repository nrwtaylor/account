import React, { useState, useEffect } from "react";
import Container from "@mui/material/Container";
import Grid from "@mui/material/Grid";
import Box from "@mui/material/Box";
import { useStripe } from "util/StripeContext";
import InviteCard from "./InviteCard";

function InviteCards() {
  const { products, userSubscriptions, loading } = useStripe();
  const [items, setItems] = useState([]);

  useEffect(() => {
    if (!loading && products && Array.isArray(products)) {
      const subscribedIds = new Set(
        (userSubscriptions || []).map(s => s.itemId).filter(Boolean)
      );
      const available = products
        .filter(p => p && p.itemId && !subscribedIds.has(p.itemId))
        .filter(p => p.data && p.data.name);
      setItems(available);
    }
  }, [products, userSubscriptions, loading]);

  if (loading) return <div>Loading...</div>;

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Box sx={{ 
        display: "grid",
        gridTemplateColumns: {
          xs: "1fr",
          sm: "repeat(2, 1fr)",
          md: "repeat(3, 1fr)"
        },
        gap: 3,
      }}>
        {items.map((item, index) => (
          <Box key={item.itemId || index}>
            <InviteCard item={item} />
          </Box>
        ))}
      </Box>
    </Container>
  );
}

export default InviteCards;
