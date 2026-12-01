import { useRouter } from "next/router";
import { useEffect, useRef, useState } from "react";
import {
  getFirestore,
  collection,
  query,
  where,
  getDocs,
} from "firebase/firestore";
import { firebaseApp } from "util/firebase";
import { Button, Container, Divider } from "@mui/material";
import Link from "next/link";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Grid,
  Typography,
  Box,
} from "@mui/material";
import StrategyData from "components/StrategyData";
import graph from "../images/graph.png";
import StrategyDataSummary from "components/StrategyDataSummary";
import SectionHeader from "components/SectionHeader";
import FaqSection from "components/FaqSection";
import { useAuth } from "util/auth";
import { redirectToCheckout } from "util/stripe";
import SubscribeButton from "components/SubscribeButton";
import Section from "components/Section";
import LongContent from "components/LongContent";
import ResultsDisclosure from "components/LongContent";
import { requireAuth } from "util/auth";
import PageLoader from "components/PageLoader";
import StrategyHeroSection from "components/StrategyHeroSection";

import UserSubscription from "components/UserSubscription";

import NonAuthUserSubscription from "components/NonAuthUserSubscription";
import InvitationDetail from "components/InvitationDetail";
import Event from "components/Event";



import { useStripe } from "util/StripeContext";
import { useMessages } from "util/MessagesContext";
import { SubscriptionProvider } from "util/SubscriptionContext";

import { getSlug, extractUuid } from "stack-js/src/util/text";

import { useSignals } from "util/db";

const db = getFirestore(firebaseApp);

// Add this helper near the top of the component
const parseSlugForUuid = (slug) => {
  if (!slug) return null;
  // Match patterns like: alert-<uuid>, job-<uuid>, event-<uuid>
  // UUID v4 pattern: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
  const uuidRegex = /^([a-z]+)-([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;
  const match = slug.match(uuidRegex);
  if (match) {
    return { type: match[1], uuid: match[2] };
  }
  return null;
};


const SubscriptionDetailPage = () => {
  const { userSubscriptions, products, loading, error } = useStripe();

const isNewCustomer = !userSubscriptions || userSubscriptions.length === 0;

  const auth = useAuth();
  const router = useRouter();
  const { slug } = router.query;
  const shortId = slug?.split("-").pop() || "";
  const [checkoutError, setCheckoutError] = useState("");
  const [strategy, setStrategy] = useState(null);

  const [product, setProduct] = useState(null);

  const [buttonStrategy, setButtonStrategy] = useState(null);


const slugInfo = parseSlugForUuid(slug);
const isUuidRoute = slugInfo !== null;

  // Initialize MessagesContext
  const messagesContext = useMessages(product?.id, product);

  // ADD THIS - Fetch signals for the itemId (following UserSubscriptions pattern)
  const itemIdsToFetch = product?.itemId ? [product.itemId] : [];
  const {
    data: tradingSignals,
    isLoading: signalsLoading,
    error: signalsError,
  } = useSignals(itemIdsToFetch);

  // Filter signals for this specific itemId
  const itemSignals = tradingSignals?.filter(
    (signal) => signal.itemId === product?.itemId
  );


  console.log("itemSignals for detail page", itemSignals);


  // ADD THIS useEffect:
  useEffect(() => {
    if (product?.id && product?.token) {
      console.log("slug: Initializing MessagesContext for product", product.id);
      messagesContext.initializeSignal();
      messagesContext.fetchSnapshot(product, 0);
      messagesContext.fetchThing(product);
    }
  }, [product?.id, product?.token]);

  const handleCheckout = async () => {
    try {
      await redirectToCheckout(item.priceId);
      setCheckoutError("");
    } catch (error) {
      let errorMessage =
        "We encountered an unexpected issue. Please try again. If the issue persists please contact us.";
      if (error.message.includes("No such price")) {
        errorMessage =
          "This subscription option is currently unavailable. Please select a different option.";
      } else if (error.message.includes("Network")) {
        errorMessage =
          "There seems to be a network issue. Please check your connection and try again.";
      }
      setCheckoutError(errorMessage);
    }
  };

  useEffect(() => {
    console.log(
      "slug useEffect TRIGGERED - userSubscriptions changed:",
      userSubscriptions
    );


  if (!router.isReady || !slug) return;

  // UUID route — skip product matching, set a minimal strategy directly
  if (isUuidRoute) {
    setStrategy({ subscriptionStatus: "Active", name: slugInfo.type });
    return;
  }



    const fetchStrategyByShortId = async () => {
      // Wait for data to load before attempting to find product

      if (!router.isReady) {
        console.log("slug Router not ready yet");
        return;
      }

      if (!shortId || loading || products.length === 0) {
        console.log("slug Returning early");
        return;
      }

      const foundProduct = products.find((p) => {
        const textA =
          getSlug(p.name.toLowerCase()) + "-" + p.itemId.slice(0, 4);
        const textB = slug;

        const test = textA === textB;
        console.log("sug Comparing:", textA, "vs", textB);
        return test;
      });

      console.log("subscription foundProduct", foundProduct);

      console.log("slug Found product:", foundProduct);

      if (foundProduct == null) {
        return;
      }
      setProduct(foundProduct);

      const userSubscription = userSubscriptions.find((item) => {
        return item.productId === foundProduct.productId;
      });

      const result = userSubscription
        ? { ...userSubscription }
        : { ...foundProduct, subscriptionStatus: "Not Subscribed" };

      console.log("slug userSubscription", userSubscription);

      setStrategy({ ...result });
    };

    console.log(
      "slug useEffect",
      shortId,
      products,
      userSubscriptions,
      loading,
      slug
    );

    fetchStrategyByShortId();
  }, [shortId, products, userSubscriptions, loading, slug]);

  useEffect(() => {
    console.log("slug auth user", auth?.user);
    if (auth?.user == null) {
      return;
    }
  }, [auth.user]);

  const [refreshKey, setRefreshKey] = useState(false);
  const prevUserRef = useRef();

  useEffect(() => {
    if (prevUserRef.current !== null && auth.user === null) {
      window.location.reload();
    }

    prevUserRef.current = auth.user;
  }, [auth.user]);

  const item = { ...buttonStrategy };

  // Show loading while waiting for data OR strategy to be set
  if (loading || !strategy) {
    return (
      <div key={refreshKey}>
        <PageLoader />
      </div>
    );
  }

  return (
    <SubscriptionProvider>
      <div key={refreshKey}>
        {/*
[slug].js
<pre>{JSON.stringify(product, null,2)}</pre>
*/}
        <StrategyHeroSection
          bgColor="default"
          size="small"
          bgImage=""
          bgImageOpacity={1}
          title={strategy.name}
          subtitle="This landing page is perfect for showing off your awesome product and driving people to sign up for a paid plan."
          HeroHex={item.heroHexBackground}
          image={item.heroUrl}
          buttonText="Get Started"
          buttonColor="primary"
          buttonPath="/pricing"
        />
        <Container maxWidth="md">
          {strategy?.subscriptionStatus === "Active" && (
            <>
              <Typography variant="h5" gutterBottom textAlign="center">
                {strategy?.data?.name}
              </Typography>

              <Grid item xs={12} my={3}>
                <Box py={1}>
                  <Typography variant="h4" gutterBottom>
                    {item.name}
                  </Typography>
                  {strategy?.subscriptionStatus !== "Active" && (
                    <Box py={1}>
                      <SubscribeButton
                        size="large"
                        variant="contained"
                        item={strategy}
                      />
                    </Box>
                  )}
                  <Typography variant="h6" fontWeight="400">
                    {strategy?.subscriptionStatus !== "Active" && (
                      <>{strategy?.data?.description}</>
                    )}
                    {strategy?.subscriptionStatus === "Active" && (
                      <>{strategy?.data?.postDescription}</>
                    )}
                  </Typography>

                  <Box py={2}>
                    {strategy?.data?.holdings?.split(" ").map((word, index) => (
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
                        <Typography color="textSecondary">{word}</Typography>
                      </Box>
                    ))}
                  </Box>
                </Box>
              </Grid>
            </>
          )}
{/*
          {strategy?.subscriptionStatus === "Active" && (
            <UserSubscription
              signals={itemSignals}
              key={strategy?.itemId}
              userSubscription={{...strategy, name: product?.name}}
              agentInput={{ showTitlePill:false, expand: "yes", showTemporalMarker: true, hidePast:true }}
              product={product}
            />
          )}
*/}

{strategy?.subscriptionStatus === "Active" && (
  isUuidRoute ? (<>
    <Event
      type={slugInfo.type}
      uuid={slugInfo.uuid}
      signals={itemSignals}
      userSubscription={{ ...strategy, name: product?.name }}
      product={product}
    />
</>
  ) : (
    <UserSubscription
      signals={itemSignals}
      key={strategy?.itemId}
      userSubscription={{ ...strategy, name: product?.name }}
      agentInput={{ showTitlePill: false, expand: "yes", showTemporalMarker: true, hidePast: true }}
      product={product}
    />
  )
)}


          {/*
        {strategy?.subscriptionStatus !== "Active" && (
          <NonAuthUserSubscription userSubscription={strategy} />
        )}
*/}
          {strategy?.subscriptionStatus !== "Active" && (
            <InvitationDetail strategy={strategy} product={product} isNewCustomer={isNewCustomer}/>
          )}
        </Container>

        <Box mt={8}>
          <Section bgColor="faq">
            <Container maxWidth="md">
              <Grid item xs={12}>
                <Typography variant="h6" gutterBottom>
                  Frequently Asked Questions
                </Typography>

                <Divider />

                <FaqSection />
              </Grid>
            </Container>
          </Section>
        </Box>
      </div>
    </SubscriptionProvider>
  );
};

export default SubscriptionDetailPage;
