import React from "react";
import { useState, useEffect } from "react";

import Container from "@mui/material/Container";
import Grid from "@mui/material/Grid";
import Card from "@mui/material/Card";
import CardMedia from "@mui/material/CardMedia";
import { CardActions, Button } from "@mui/material";

import Avatar from "@mui/material/Avatar";
import CardContent from "@mui/material/CardContent";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Section from "components/Section";
import SectionHeader from "components/SectionHeader";
import { apiRequest } from "util/util";

import { SubscriptionProvider } from "util/SubscriptionContext";
import { useStripe } from "util/StripeContext";

import PageLoader from "./PageLoader";
import { useItem, useSignalsByItem } from "util/db";
import ItemData from "./ItemData";

import UserSubscription from "./UserSubscription";
import LoadingIndicator from "./LoadingIndicator";

import { requireAuth } from "util/auth";
import { useSignals } from "util/db";

import Link from "next/link";

function UsersSubscriptions(props) {
  const { userSubscriptions, products, loading, error } = useStripe();

  console.log("UserSubscriptions userSubscriptions abc", userSubscriptions);

  console.log("UserSubscriptions products", products);

  //console.log("UserSubscriptions product priceId", product.priceId);

  /*
function generateInvites(products, userSubscriptions) {
    // Extract itemIds from userSubscriptions for easy lookup
    const userSubscriptionIds = new Set(userSubscriptions.map(subscription => subscription.itemId));

    // Filter products to find those not in userSubscriptions
    const invites = products.filter(product => !userSubscriptionIds.has(product.itemId));

    return invites;
}
*/

useEffect(() => {
  console.log("UsersSubscriptions re-rendered with subscriptions:", userSubscriptions);
}, [userSubscriptions]);

  const subscriptionsWithItemIds = userSubscriptions.map((subscription) => {
    // Find the product that matches the subscription's price_id
    /*
    const matchedProduct = products.find((product) => {
      console.log("userSubscriptions product price_id", product.price_id);
      return product.priceId === subscription.price_id;
    });
*/
    const matchedProduct = products.find((product) => {
      console.log("userSubscriptions product price_id", product.price_id);
      return product.itemId === subscription.itemId;
    });

    console.log("UserSubscriptions matchedroduct", matchedProduct);

    console.log(
      "UserSubscriptions subscription price_id",
      subscription.price_id
    );

    // Extract itemId from the matched product
    const itemId = matchedProduct ? matchedProduct.itemId : null;

    console.log("item id match", itemId);
    console.log(
      "Matched item ID for price_id",
      subscription.price_id,
      "is",
      itemId
    );

    // Return a new object including the original subscription data and the itemId
    return { ...subscription, itemId };
  });

  const subscribedItemIds = subscriptionsWithItemIds
    .map((sub) => sub.itemId)
    .filter((itemId) => itemId != null); // Ensure null itemIds are removed

  console.log("Subscribed item IDs:", subscribedItemIds);

  // Use the correct item IDs array with useSignals
  const {
    data: tradingSignals,
    isLoading: signalsLoading,
    error: signalsError,
  } = useSignals(subscribedItemIds);

  useEffect(() => {
    console.log("Fetched trading signals:", tradingSignals);
    console.log("signals error:", signalsError);
  }, [tradingSignals, signalsError]); // This effect runs when tradingSignals changes

  useEffect(() => {
    console.log("UserSubscriptions products", products);
  }, [products]);

  // Show loading state first
  if (loading) {
    return <LoadingIndicator />;
  }

  if (error) return <div>Error: {error.message}</div>;

  // Check if userSubscriptions is null/undefined (not yet loaded) vs empty array (loaded but empty)
  if (!userSubscriptions) {
    return <LoadingIndicator />;
  }

  if (userSubscriptions.length <= 0) {
    return (
      <>
        <SubscriptionProvider>
          <pre>{JSON.stringify(userSubscriptions, null, 2)}</pre>
          <Section
            bgColor={props.bgColor}
            size={props.size}
            bgImage={props.bgImage}
            bgImageOpacity={props.bgImageOpacity}
          >
            <Container>
              <Typography variant="h4" gutterBottom>
                You have no active subscriptions.{" "}
              </Typography>
              <Typography variant="h5">
                <Link href={`/invites`} passHref={true} legacyBehavior={true}>
                  Subscribe to an invite
                </Link>
                &nbsp; to start receiving subscriptions.{" "}
              </Typography>
              {/* <StrategiesPage/> */}
            </Container>
          </Section>
        </SubscriptionProvider>
      </>
    );
  }

  //    console.log("user subscriptions", userSubscriptions);
  return (
    <>
      <SubscriptionProvider>
        <Section
          bgColor={props.bgColor}
          size="normal"
          bgImage={props.bgImage}
          bgImageOpacity={props.bgImageOpacity}
        >
          {/*<pre>{JSON.stringify(userSubscriptions, null,2)}</pre>*/}
          {/*{JSON.stringify(products, null, 2)}*/}
          <Container maxWidth="md">
            <Typography variant="h5" gutterBottom textAlign="center">
              Your Subscriptions
            </Typography>

            {/*        <Grid container spacing={2}> */}

            {/*<Grid container>*/}

            {subscriptionsWithItemIds.map((subscription) => {
              // Find the signals for this subscription's itemId
              const itemSignals = tradingSignals?.filter(
                (signal) => signal.itemId === subscription.itemId
              );

              const product = products.find((product) => {
                return product.productId == subscription.productId;
              });

              return (
                  <Grid
                    item
                    xs={12}
                    sx={{ mb: 2 }}
                    key={subscription.subscriptionId}
                  >
                    {/*              <Grid item xs={12}>*/}
{/*{JSON.stringify(subscription, null,2)}*/}
                    {/*{subscription?.subscriptionId}*/}
                    <Box key={subscription.subscriptionId} sx={{ mb: 2 }}>
                      <UserSubscription
                        ///              key={subscription?.itemId}
                        signals={itemSignals}
                        userSubscription={{
                          ...subscription,
                          name: product?.name,
                        }}
                        product={product}
                        agentInput={{
                          expand: "no",
                          onlyImage: true,
                          nearFutureOnly: true,
                          exploreButtonsDisabled: true,
                          hidePast: true,
                          showTemporalMarker: false,
showTitlePill:true,
                        }}
                      />
                    </Box>
                  </Grid>
              );
            })}
            {/*
        </Grid>*/}
          </Container>
        </Section>
      </SubscriptionProvider>
    </>
  );
}

export default requireAuth(UsersSubscriptions);
