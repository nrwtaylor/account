import { useState, useEffect } from "react";
import { apiRequest } from "util/util";
import { useAuth } from "./auth";

const items = [];

function mergeArrays(array1, array2) {
  const mergedArray = [];

  // Create a map for the second array for quick lookup
  const map = new Map();
  for (const item of array2) {
    map.set(item.id, item);
  }

  // Iterate through the first array and merge with the second array
  for (const item of array1) {
    const match = map.get(item.itemId);
    if (match) {
      // Merge the objects (you can customize how you want to merge them)
      mergedArray.push({ ...item, ...match });
    }
  }

  return mergedArray;
}

export function useStripeData() {
  const [userSubscriptions, setUserSubscriptions] = useState([]);
  const [products, setProducts] = useState([]);
  const [loadingSubscriptions, setLoadingSubscriptions] = useState(true);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [userInvites, setUserInvites] = useState([]);
  const [loadingInvites, setLoadingInvitations] = useState(true);
  const [referralData, setReferralData] = useState(null);
  const [loadingReferrals, setLoadingReferrals] = useState(true);

  const [referralHistory, setReferralHistory] = useState(null);
  const [loadingReferralHistory, setLoadingReferralHistory] = useState(false);

  const [error, setError] = useState(null);
  const [shouldFetchSubscriptions, setShouldFetchSubscriptions] =
    useState(false);
  const { authChecked, user } = useAuth();

  const changeReferralCode = async (newCode) => {
    if (!user) {
      throw new Error("User not authenticated");
    }

    try {
      const response = await apiRequest(
        "api/greywolf/changeReferralCode",
        "POST",
        { newCode: newCode }
      );

      console.log("functions response", response);

      if (!response?.ok) {
        throw new Error(response?.error || "Failed to change referral code");
      }

      return response;
    } catch (err) {
      console.error("functions changeReferralCode err", err);
      throw err;
    }
  };

const getInsight = async (uuid, subject, subscriptionText, subscriptionId = null) => {
  if (!user) {
    throw new Error("User not authenticated");
  }
  try {
    const response = await apiRequest(
      "api/greywolf/getInsight",
      "POST",
      {
        uuid:             uuid,
        subject:          subject,
        subscriptionText: subscriptionText,
        subscriptionId: subscriptionId
      }
    );
    console.log("functions getInsight response", response);
 //   if (!response?.ok) {
 //     throw new Error(response?.error || "Failed to get insight");
 //   }


if (response?.error || !response) {
  throw new Error(response?.error || "Failed to get insight");
}

    return response;
  } catch (err) {
    console.error("functions getInsight err", err);
    throw err;
  }
};

  const getSubscriberThing = async (uuid) => {


    try {
      const response = await apiRequest(
        "api/greywolf/getSubscriberThing",
        "POST",
        { uuid }
      );
console.log("getSubscriberThing response", response);
  //    if (!response?.ok) {
    //    throw new Error(response?.error || "Failed to fetch thing");
  //    }

      return response;
 

   } catch (err) {
      console.error("functions getSubscriberThing err", err);
      throw err;
    }

  };

  // Add cancelSubscription function
  const cancelSubscription = async (subscriptionId) => {
    console.log("functions cancelSubscription", subscriptionId);

    if (!user) {
      throw new Error("User not authenticated");
    }

    try {
      const response = await apiRequest(
        "api/greywolf/cancelSubscription",
        "POST",
        { subscriptionId: subscriptionId }
      );

      console.log("functions cancelSubscription response", response);

      if (!response?.ok) {
        throw new Error(response?.error || "Failed to cancel subscription");
      }
      /*
      // Remove the cancelled subscription from local state
      setUserSubscriptions((prevSubscriptions) =>
        prevSubscriptions.filter((sub) => sub.subscriptionId !== subscriptionId)
      );
*/

      // Remove the cancelled subscription from local state
      setUserSubscriptions((prevSubscriptions) => {
        const filtered = prevSubscriptions.filter(
          (sub) => sub.subscriptionId !== subscriptionId
        );
        console.log(
          "functions cancelSubscription FILTERING: before length:",
          prevSubscriptions.length,
          "after length:",
          filtered.length
        );
        return filtered;
      });

      console.log("functions cancelSubscription - setUserSubscriptions CALLED");

      return response?.cancelledSubscription;
    } catch (err) {
      console.error("functions cancelSubscription err", err);
      throw err;
    }
  };

  const refetchReferralStats = async () => {
    if (!user?.stripeCustomerId) {
      return;
    }

    setLoadingReferrals(true);

    try {
      const response = await apiRequest("api/greywolf/getReferralStats", "GET");

      if (response.ok) {
        //      setReferralData(response);
        setReferralData(response?.referralStats);
      }
    } catch (err) {
      console.error("functions refetchReferralStats err", err);
    } finally {
      setLoadingReferrals(false);
    }
  };

  // Fetch detailed subscription information
  const fetchSubscriptionDetails = async (subscriptionId) => {
    console.log("functions fetchSubscriptionDetails", subscriptionId);

    if (!user) {
      throw new Error("User not authenticated");
    }

    try {
      const response = await apiRequest(
        "api/greywolf/getSubscriberSubscription",
        "POST",
        { subscriptionId: subscriptionId }
      );

      console.log("functions fetchSubscriptionDetails response", response);

      if (!response?.ok) {
        throw new Error(
          response?.error || "Failed to fetch subscription details"
        );
      }

      return response?.subscriptionDetails;
    } catch (err) {
      console.error("functions fetchSubscriptionDetails err", err);
      throw err;
    }
  };

  // Apply coupon to subscription
  const applySubscriptionCoupon = async (subscriptionId, couponCode) => {
    console.log(
      "functions applySubscriptionCoupon",
      subscriptionId,
      couponCode
    );

    if (!user) {
      throw new Error("User not authenticated");
    }

    try {
      const response = await apiRequest(
        "api/greywolf/applySubscriptionCoupon",
        "POST",
        {
          subscriptionId: subscriptionId,
          couponCode: couponCode.toUpperCase().trim(),
        }
      );

      console.log("functions applySubscriptionCoupon response", response);
      if (!response?.ok) {
        throw new Error(response?.error || "Failed to apply coupon");
      }

      // Update local state to reflect the new coupon
      setUserSubscriptions((prevSubscriptions) =>
        prevSubscriptions.map((sub) =>
          sub.subscriptionId === subscriptionId
            ? {
                ...sub,
                activeCoupon: response?.couponApplication?.coupon_applied,
                currentPrice: response?.couponApplication?.pricing?.new_price,
              }
            : sub
        )
      );

      return response?.couponApplication;
    } catch (err) {
      console.error("functions applySubscriptionCoupon err", err);
      throw err;
    }
  };

  // Add this function inside useStripeData hook
  const fetchReferralHistory = async () => {
    if (!user?.stripeCustomerId) {
      return null;
    }

    setLoadingReferralHistory(true);

    try {
      const response = await apiRequest(
        "api/greywolf/getReferralHistory",
        "GET"
      );

      if (response.ok) {
        setReferralHistory(response?.referrals);
      }
    } catch (err) {
      console.error("functions getReferralHistory err", err);
    } finally {
      setLoadingReferralHistory(false);
    }
  };
/*
useEffect(() => {
  let isComponentMounted = true;

  const handleFetchInvites = async () => {
console.log("functions handleFetchInvites mount");
    try {
      const response = await apiRequest("api/greywolf/getInvites", "POST", {
        subject: "hey",
      });
      console.log("functions apiRequest getInvites response", response);
      if (!response.ok) throw new Error("Failed to fetch invites");
      if (isComponentMounted) {
        setUserInvites(response.data.invites);
        setLoadingInvitations(false);
      }
    } catch (err) {
      console.error("functions getInvites err", err);
      if (isComponentMounted) {
        setLoadingInvitations(false);
      }
    }
  };

  handleFetchInvites();

  return () => { isComponentMounted = false; };
}, []);
*/
  useEffect(() => {
    console.log("functions authChecked user changed", authChecked, user);
    if (user === null) {
      return;
    }

    if (user === false) {
      setUserSubscriptions([]);
      setUserInvites([]);

      setLoadingSubscriptions(false);

      setLoadingInvitations(false);
      return;
    }

    /*
    if (authChecked && !user) {

      setLoadingSubscriptions(false);
      return;
    }
*/
  }, [authChecked, user]);

  useEffect(() => {
    console.log("functions authChecked user", authChecked, user);

    if (!user) {
      return;
    }

    console.log("functions user", user);

    // Set loading to true when starting to fetch
    setLoadingSubscriptions(true);
    setLoadingInvitations(true);

    let isComponentMounted = true;

    const handleFetchSubscriptions = async () => {
      console.log("functions handleFetchSubscriptions user", user);

      if (!user.stripeCustomerId) {
        if (isComponentMounted) {
          setLoadingSubscriptions(false);
        }
        return;
      }

      try {
        console.log(
          "functions apiRequest getSubscriptions",
          user.stripeCustomerId
        );

        const response = await apiRequest(
          "api/greywolf/getSubscriptions",
          "POST",
          {
            customerId: user.stripeCustomerId,
          }
        );

        console.log("functions apiRequest getSubscriptions response", response);
        console.log(
          "functions apiRequest getSubscriptions response subscriptions",
          response?.subscriptions
        );

        if (!response.ok) throw new Error("Failed to fetch subscriptions");

        if (isComponentMounted) {
          setUserSubscriptions(response.subscriptions);
          setLoadingSubscriptions(false);
        }
      } catch (err) {
        console.error("functions err", err);
        if (isComponentMounted) {
          setError(err.toString());
        }
      }
    };

    handleFetchSubscriptions();

    const handleFetchInvites = async () => {
      console.log("functions handleFetchInvites user", user);

      if (!user.stripeCustomerId) {
        if (isComponentMounted) {
          setLoadingSubscriptions(false);
        }
        return;
      }

      try {
        console.log("functions apiRequest getInvites", user.stripeCustomerId);

        const response = await apiRequest("api/greywolf/getInvites", "POST", {
          subject: "hey",
        });

        console.log("functions apiRequest getInvites user authChecked response", response);

        if (!response.ok) throw new Error("Failed to fetch invites");

        if (isComponentMounted) {
          console.log("functions handleFetchInvites response", response);



          setUserInvites(response.invites);
          setLoadingInvitations(false);
        }
      } catch (err) {
        console.error("functions getInvites err", err);
        if (isComponentMounted) {
          setError(err.toString());
        }
      }
    };

    handleFetchInvites();

    const handleFetchReferrals = async () => {
      console.log("functions handleFetchReferrals user", user);

      if (!user.stripeCustomerId) {
        if (isComponentMounted) {
          setLoadingReferrals(false);
        }
        return;
      }

      try {
        console.log("functions apiRequest getReferralStats");

        const response = await apiRequest(
          "api/greywolf/getReferralStats",
          "GET"
        );

        console.log("functions apiRequest getReferralStats response", response);

        if (!response.ok) throw new Error("Failed to fetch referral stats");

        if (isComponentMounted) {
          setReferralData(response?.referralStats);
          setLoadingReferrals(false);
        }
      } catch (err) {
        console.error("functions getReferralStats err", err);
        if (isComponentMounted) {
          setLoadingReferrals(false);
          // Don't set error, just fail silently for referrals
        }
      }
    };

    handleFetchReferrals();

    return () => {
      isComponentMounted = false;
    };
  }, [user, authChecked]);

  // Fetch products
  useEffect(() => {
    let isComponentMounted = true;
    setLoadingProducts(true);
    const fetchProducts = async () => {
      console.log("functions fetchProducts user", user);

      try {
        console.log("functions apiRequest getStripeProducts start");
        const response = await apiRequest(
          "api/greywolf/getStripeProducts",
          "GET"
        );

        if (response == null)
          throw new Error("Failed to fetch products (1000)");

        console.log("response", response);
        if (!response.ok) throw new Error("Failed to fetch products (1001)");

      const productsWithLocal = response.products;

       isComponentMounted && setProducts(productsWithLocal);




      } catch (err) {
        console.error("functions useStripeData err", err);
        isComponentMounted && setError(err.toString());
      } finally {
        isComponentMounted && setLoadingProducts(false);
      }
    };

    fetchProducts();

    return () => {
      isComponentMounted = false;
    };
  }, []);

  // Function to update subscription metadata
  const updateSubscriptionMetadata = async (subscriptionId, metadata) => {
    console.log(
      "functions updateSubscriptionMetadata",
      subscriptionId,
      metadata
    );

    console.log("functions updateSubscriptionMetadata user object:", user); // ADD THIS LINE
    console.log("functions updateSubscriptionMetadata user.uid:", user?.uid); // ADD THIS LINE

    if (!user) {
      throw new Error("User not authenticated");
    }

    try {
      const response = await apiRequest(
        "api/greywolf/setSubscriberSubscription",
        "POST",
        {
          user: user,
          subscriptionId: subscriptionId,
          metadata: metadata,
        }
      );

      console.log(
        "functions apiRequest setSubscriberSubscription response",
        response
      );

      if (!response.ok) {
        throw new Error(
          response.error || "Failed to update subscription metadata"
        );
      }

      // Update local state to reflect the change
      setUserSubscriptions((prevSubscriptions) =>
        prevSubscriptions.map((sub) =>
          sub.subscriptionId === subscriptionId
            ? { ...sub, metadata: { ...sub.metadata, ...metadata } }
            : sub
        )
      );

      return response;
    } catch (err) {
      console.error("functions updateSubscriptionMetadata err", err);
      throw err;
    }
  };

  const isLoading = loadingSubscriptions || loadingProducts;

  console.log("functions loadingSubscriptions", loadingSubscriptions);

useEffect(()=>{

console.log("functions products", products);

},[products]);

  return {
    userSubscriptions,
    userInvites,
    products,
    referralData,
    loadingReferrals,
    referralHistory,
    loadingReferralHistory,
    fetchReferralHistory,
    changeReferralCode,
    loading: isLoading,
    error,
    updateSubscriptionMetadata, // Export the new function
    cancelSubscription,
    fetchSubscriptionDetails, // Add this
    applySubscriptionCoupon, // Add this
    refetchReferralStats,
    getSubscriberThing,
getInsight,
  };
}
