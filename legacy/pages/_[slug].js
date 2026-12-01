import { useRouter } from "next/router";
import { useEffect, useRef, useState } from "react";
import {
  getFirestore,
  collection,
  query,
  where,
  getDocs,
} from "firebase/firestore"; // Adjusted imports to include query-related functions
import { firebaseApp } from "util/firebase"; // Make sure this path matches your project structure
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

import { useStripe } from "util/StripeContext";

import { getSlug, extractUuid } from "stack-js/src/util/text";

const db = getFirestore(firebaseApp);

const SubscriptionDetailPage = () => {
  const { userSubscriptions, products, loading, error } = useStripe();

/*
  useEffect(() => {
    console.log("subscription userSubscriptions", userSubscriptions);
  }, [userSubscriptions]);
*/

  const auth = useAuth();
  const router = useRouter();
  const { slug } = router.query; // Extract the slug from the URL
  // Assuming the slug's format allows us to directly use it as the shortId
  const shortId = slug?.split("-").pop() || "";
  const [checkoutError, setCheckoutError] = useState("");
  const [strategy, setStrategy] = useState(null);

  const [buttonStrategy, setButtonStrategy] = useState(null);

  const handleCheckout = async () => {
    try {
      await redirectToCheckout(item.priceId);
      setCheckoutError(""); // Clear any existing error messages on success
    } catch (error) {
      // Customize the error message here based on the error type or message
      let errorMessage =
        "We encountered an unexpected issue. Please try again. If the issue persists please contact us.";
      if (error.message.includes("No such price")) {
        errorMessage =
          "This subscription option is currently unavailable. Please select a different option.";
      } else if (error.message.includes("Network")) {
        errorMessage =
          "There seems to be a network issue. Please check your connection and try again.";
      }
      // Set the custom error message
      setCheckoutError(errorMessage);
    }
  };

  useEffect(() => {
    const fetchStrategyByShortId = async () => {
      if (shortId) {
        // Construct a query against the 'items' collection where 'shortId' field matches our extracted shortId
//alert(JSON.stringify(products, null,2))
        const foundProduct = products.find((p) => {
          const textA =
            getSlug(p.name.toLowerCase()) + "-" + p.itemId.slice(0, 4);
          const textB = slug;

          const test = textA === textB;

          return test;
        });

        console.log("subscription foundProduct", foundProduct);

        if (foundProduct == null) {
          return;
        }

        const userSubscription = userSubscriptions.find((item) => {
          return item.productId === foundProduct.productId;
        });

const result = userSubscription
  ? { ...userSubscription }
  : { ...foundProduct, subscriptionStatus: "Not Subscribed" };



        console.debug("slug userSubscription", userSubscription);

setStrategy({...result});
      }
    };

    fetchStrategyByShortId();
  }, [shortId]);

  useEffect(() => {
    if (auth?.user == null) {
      return;
    }
  }, [auth.user]);

  //TEST

  const [refreshKey, setRefreshKey] = useState(false);
  const prevUserRef = useRef();

  useEffect(() => {
    // Check if user has changed from non-null to null
    if (prevUserRef.current !== null && auth.user === null) {
      // Reload the page if user changes from non-null to null
      window.location.reload();
      //setRefreshKey(!refreshKey);
    }

    // Update the ref with the current user value
    prevUserRef.current = auth.user;
  }, [auth.user]); // Dependency array includes user
/*
  const i = items.find((item) => {
    return item.id == buttonStrategy?.itemId;
  });
*/
  //  const item = { ...i, ...buttonStrategy, Compounding_Annual_Return: 0, Net_Profit: 0 };

  const item = { ...buttonStrategy };

  if (!strategy)
    return (
      <div key={refreshKey}>
        <PageLoader />
      </div>
    );

  return (
    <div key={refreshKey}>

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
      {/*<pre>{JSON.stringify(auth, null, 2)}</pre>*/}
      <Container maxWidth="md">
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
{/*
            <Box py={2}>
              <Box
                sx={{
                  borderRadius: 1, // Optional: adds rounded corners (value is theme-specific)
                  p: 1, // Adds padding inside the box
                  display: "inline-block", // Makes the box only as wide as its content
                  backgroundColor: "#fbe3ad",
                }}
              >
                <Typography color="textSecondary">Assets </Typography>
              </Box>
            </Box>

            <Typography variant="subtitle1">{strategy?.data?.holdings}</Typography>
*/}

<Box py={2}>
  {strategy?.data?.holdings?.split(' ').map((word, index) => (
    <Box
      key={index}
      sx={{
        borderRadius: 1,
        p: 1,
        display: "inline-block",
        backgroundColor: "#fbe3ad",
        mr: 1, // Adds margin-right between boxes
        mb: 1, // Adds margin-bottom for wrapped boxes
      }}
    >
      <Typography color="textSecondary">{word}</Typography>
    </Box>
  ))}
</Box>



          </Box>
        </Grid>

        {strategy?.subscriptionStatus === "Active" && (
          <UserSubscription
            key={strategy?.itemId}
            //              signals={itemSignals}
            userSubscription={strategy}
            //              product={item}
            agentInput={{ expand: "yes" }}
          />
        )}

        {strategy?.subscriptionStatus !== "Active" && (
          <NonAuthUserSubscription userSubscription={strategy} />
        )}

        {/*
        <Typography variant="h5">Performance</Typography>
        <Box pb={1}>
          <Divider />
        </Box>
        <Typography variant="body1">
          Backtest Performance Data: 1/1/2008 - 12/31/2023
        </Typography>
        <Typography variant="body1" gutterBottom>
          These are backtested performance results and are hypothetical in
          outcomes and subject to inherent limitations. Learn more
        </Typography>

        <Grid container spacing={3}>
          <Grid item xs={12}>
            <Box py={3}>
              <StrategyDataSummary item={item} />
            </Box>
          </Grid>
          <Grid item xs={12} md={12}>
            <Box>
              <Typography variant="h6" gutterBottom>
                Hypothetical Growth of $10,000 against S&P Benchmark
              </Typography>
              <Box pb={1}>
                <Divider />
              </Box>
              <img src={item.returnChartUrl} width="100%" />
            </Box>
          </Grid>

          <Grid item xs={12}>
            <Typography variant="h6" gutterBottom>
              Key Statistics
            </Typography>
            <Box pb={1}>
              <Divider />
            </Box>

            <StrategyData />
          </Grid>

          <Grid item xs={12} md={6}>
            <Box>
              <Typography variant="h6" gutterBottom>
                Financial Crisis Performance
              </Typography>
              <Box pb={1}>
                <Divider />
              </Box>
              <img src={item.financialCrisisUrl} width="100%" />
            </Box>
          </Grid>

          <Grid item xs={12} md={6}>
            <Box>
              <Typography variant="h6" gutterBottom>
                Covid Performance
              </Typography>
              <Box pb={1}>
                <Divider />
              </Box>
              <img src={item.covidPerformanceUrl} width="100%" />
            </Box>
          </Grid>
        </Grid>
*/}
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
  );
};

export default SubscriptionDetailPage;
