import React, { useEffect } from "react";
import { Button, Typography, Box, Skeleton } from "@mui/material";
// Remove useUserSubscriptions as it's no longer directly used
import { redirectToCheckout } from "util/stripe"; // Ensure path correctness

import { useStripe } from "util/StripeContext";
import { useAuth } from "util/auth";

const SubscribeButton = ({ item, ...rest }) => {
  const { userSubscriptions, products, loading, error } = useStripe();
  const [checkoutError, setCheckoutError] = React.useState("");
  const auth = useAuth();

  // Calculate spots available from real stats
  const stats = item?.stats;
  const capacity = parseInt(item?.data?.subscriberCapacity || "0");
  const currentSubs = stats?.currentSubscribers || 0;
  const spotsAvailable = Math.max(0, capacity - currentSubs);

  useEffect(() => {
    if (error == null) {
      return;
    }

    console.error("SubscribeButton error", error);
  }, [error]);

  // Function to find the default price of the item
  const getDefaultPriceForItem = () => {
    console.log("SubscribeButton products", products);

    const matchingProduct = products.find(
      (product) => product.itemId === item.itemId
    );

    console.log("SubscribeButton matchingProduct", matchingProduct);

    return matchingProduct ? matchingProduct.defaultPrice : null;
  };

  const defaultPrice = getDefaultPriceForItem();

  const handleCheckout = async (event) => {
    event.stopPropagation();

    const priceIdToUse = defaultPrice ? defaultPrice.id : item.priceId;
    // Assuming `auth.user` is truthy when the user is authenticated
    if (!auth.user) {
      // If the user is not authenticated, redirect them to the signup page.
      // Adjust the redirect logic according to your application's routing and state management
      const signupUrl = `/auth/signup?next=/purchase/${priceIdToUse}`;
      window.location.href = signupUrl;
      return; // Prevent further execution
    }

    try {
      // const priceIdToUse = defaultPrice ? defaultPrice.id : item.priceId;
      await redirectToCheckout(priceIdToUse);
      setCheckoutError("");
    } catch (error) {
      console.error("SubscribeButton error", error);
      setCheckoutError("An unexpected issue occurred. Please try again.");
    }
  };

  console.log("subscribe button user subscriptions", userSubscriptions);

  const isAlreadySubscribed = () => {
    const priceObj = getDefaultPriceForItem(); // may be null or a price object
    if (!priceObj || !priceObj.id) return false;

    const priceIdToUse = String(priceObj.id);

    if (!Array.isArray(userSubscriptions)) {
      console.log("userSubscriptions is undefined or not an array");
      return false;
    }

    return userSubscriptions.some((sub) => {
      const subPriceId =
        sub && sub.price_id != null ? String(sub.price_id) : null;
      const status = sub && sub.subscriptionStatus;
      return subPriceId === priceIdToUse && status === "Active";
    });
  };

  const subscriptionPrice = defaultPrice
    ? (defaultPrice.unit_amount / 100).toFixed(2)
    : "N/A";
/*
  const isDisabled = () => {
    //return true;
    const status = item?.subscriptionStatus;
    return status === "Active";
  };
*/

const isDisabled = () => {
  const status = item?.subscriptionStatus;
  return status === "Active" || spotsAvailable <= 0;
};

/*
  const buttonText = isDisabled()
    ? "Subscribed"
    : `Subscribe ($${subscriptionPrice}/mo)`;
*/

const buttonText = isDisabled()
  ? item?.subscriptionStatus === "Active"
    ? "Subscribed"
    : `Fully Subscribed ($${subscriptionPrice}/mo)`
  : `Subscribe ($${subscriptionPrice}/mo)`;


  return (
    <div>
      <Button
        type="button"
        onClick={handleCheckout}
        disabled={isDisabled()}
        //        disabled={isAlreadySubscribed() || !getDefaultPriceForItem()}
        {...rest}
        sx={{ borderRadius: "0px" }}
      >
        {buttonText}
      </Button>
      {checkoutError && (
        <Box pt={1}>
          <Typography color="error">{checkoutError}</Typography>
        </Box>
      )}
    </div>
  );
};

export default SubscribeButton;
