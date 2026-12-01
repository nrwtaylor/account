import React, { useState, useEffect } from "react";
import Container from "@mui/material/Container";
import Box from "@mui/material/Box";
import { useStripe } from "util/StripeContext";
import InviteCard from "./InviteCard";

function InviteCards({filter = null}) {
  const { products, userSubscriptions, loading } = useStripe();
  const [items, setItems] = useState([]);

const isNewCustomer = !userSubscriptions || userSubscriptions.length === 0;

  //  const isDev = process.env.NODE_ENV === "development";
  const isDev = false;





/*

  useEffect(() => {
    if (!loading && products && Array.isArray(products)) {
      const subscribedIds = new Set(
        (userSubscriptions || []).map((s) => s.itemId).filter(Boolean)
      );
      const available = products
        .filter((p) => p && p.itemId && !subscribedIds.has(p.itemId))
        .filter((p) => p.data && p.data.name);
      setItems(available);
    }
  }, [products, userSubscriptions, loading]); // Add auth.user as dependency



*/


  useEffect(() => {
    if (!loading && products && Array.isArray(products)) {
      const subscribedIds = new Set(
        (userSubscriptions || []).map((s) => s.itemId).filter(Boolean)
      );
      let available = products
        .filter((p) => p && p.itemId && !subscribedIds.has(p.itemId))
        .filter((p) => p.data && p.data.name);
      
      if (filter && filter.length > 0) {
        available = available.filter((p) => filter.includes(p.itemId));
      }
      
      setItems(available);
    }
  }, [products, userSubscriptions, loading, filter]);








  if (loading) return <div>Loading...</div>;

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            sm: "repeat(2, 1fr)",
            md: "repeat(3, 1fr)",
          },
          gap: 3,
          width: "100%",
        }}
      >
        {/*<pre>{JSON.stringify(items, null, 2)}</pre>*/}

        {items.map((item, index) => (
          <Box
            key={item.itemId || index}
            sx={{ minWidth: 0, overflow: "hidden" }}
          >
            <InviteCard item={item} isDev={isDev} isNewCustomer={isNewCustomer}/>
          </Box>
        ))}
      </Box>
    </Container>
  );
}

export default InviteCards;
