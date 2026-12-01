import React from "react";

import {
  useQuery,
  hashQueryKey,
  QueryClient,
  QueryClientProvider as QueryClientProviderBase,
  useQueryClient,
  useMutation,
} from "@tanstack/react-query";
import {
  getFirestore,
  onSnapshot,
  doc,
  collection,
  query,
  where,
  orderBy,
  getDoc,
  setDoc,
  updateDoc,
  addDoc,
  deleteDoc,
  getDocs,
  serverTimestamp,
} from "firebase/firestore";
import { firebaseApp } from "./firebase";
import { useState, useEffect } from "react";

// Initialize Firestore
const db = getFirestore(firebaseApp);

// React Query client
const client = new QueryClient();


/***** Admin */ ///////
export function useAdmin(uid) {
  // Query function to check if a user is an admin
  async function checkAdminStatus(uid) {
    if (!uid) return false; // Ensure uid is present, or directly return false

    try {
      const docRef = doc(db, "admins", uid);
      const docSnap = await getDoc(docRef);
      return docSnap.exists(); // Directly return the boolean status of the document existence
    } catch (error) {
      // Log the error or handle it as needed
      console.error(error);
      return false; // Interpret permission errors or other failures as "not an admin"
    }
  }

  const {
    data: isAdmin,
    isLoading,
    error,
  } = useQuery(["adminStatus", uid], () => checkAdminStatus(uid), {
    enabled: !!uid, // Ensure the query runs only if uid is truthy
  });

  // Log the admin status for debugging
  useEffect(() => {
    if (error) {
      console.error("Error fetching admin status:", error);
    }
    console.log("Is Admin:", isAdmin);
  }, [isAdmin, error]);

  return { isAdmin, isLoading, error };
}

/**** USERS ****/

// Subscribe to user data
// Note: This is called automatically in `auth.js` and data is merged into `auth.user`
export function useUser(uid) {
  console.log("db uid", uid);

  // Manage data fetching with React Query: https://tanstack.com/query/v4/docs/react/overview
  return useQuery(
    // Unique query key: https://tanstack.com/query/v4/docs/react/guides/query-keys
    ["user", { uid }],
    // Query function that subscribes to data and auto-updates the query cache
    createQuery(() => doc(db, "users", uid)),
    // Only call query function if we have a `uid`
    { enabled: !!uid }
  );
}

// Fetch user data once (non-hook)
// Useful if you need to fetch data from outside of a component
export function getUser(uid) {
  return getDoc(doc(db, "users", uid)).then(format);
}

// Create a new user
export function createUser(uid, data) {
  return setDoc(doc(db, "users", uid), data, { merge: true });
}

// Update an existing user
export function updateUser(uid, data) {
  return updateDoc(doc(db, "users", uid), data);
}

/**** ITEMS ****/
/* Example query functions (modify to your needs) */

// Subscribe to item data
export function useItem(id) {
  return useQuery(
    ["item", { id }],
    createQuery(() => doc(db, "items", id)),
    { enabled: !!id }
  );
}

// Subscribe to all items
export function useItems() {
  return useQuery(
    ["items"],
    createQuery(() =>
      query(
        collection(db, "items"),
        orderBy("createdAt", "desc") // Assuming you want them ordered by creation time
      )
    ),
    { enabled: true } // Always enabled since we always want to fetch all items
  );
}

// Fetch item data once
export function useItemOnce(id) {
  return useQuery(
    ["item", { id }],
    // When fetching once there is no need to use `createQuery` to setup a subscription
    // Just fetch normally using `getDoc` so that we return a promise
    () => getDoc(doc(db, "items", id)).then(format),
    { enabled: !!id }
  );
}

// Subscribe to all items by owner
export function useItemsByOwner(owner) {
  return useQuery(
    ["items", { owner }],
    createQuery(() =>
      query(
        collection(db, "items"),
        where("owner", "==", owner),
        orderBy("createdAt", "desc")
      )
    ),
    { enabled: !!owner }
  );
}

// Create a new item
// export function createItem(data) {
//   return addDoc(collection(db, "items"), {
//     ...data,
//     createdAt: serverTimestamp(),
//   });
// }

export function createItem(jsonData) {
  return addDoc(collection(db, "items"), {
    ...jsonData,
    createdAt: serverTimestamp(),
  }).then((docRef) => {
    // Use the returned docRef to get the document ID and update the document with its itemId
    return updateDoc(doc(db, "items", docRef.id), {
      itemId: docRef.id,
    }).then(() => {
      // Optionally, return the updated document or the document ID here if needed
      return docRef.id; // This line is optional depending on what you need to return
    });
  });
}

// Update an item
export function updateItem(id, data) {
  return updateDoc(doc(db, "items", id), data);
}

// Delete an item
export function deleteItem(id) {
  return deleteDoc(doc(db, "items", id));
}

/**** HELPERS ****/

// Store Firestore unsubscribe functions
const unsubs = {};

function createQuery(getRef) {
  // Create a query function to pass to `useQuery`
  return async ({ queryKey }) => {
    let unsubscribe;
    let firstRun = true;
    // Wrap `onSnapshot` with a promise so that we can return initial data
    const data = await new Promise((resolve, reject) => {
      unsubscribe = onSnapshot(
        getRef(),
        // Success handler resolves the promise on the first run.
        // For subsequent runs we manually update the React Query cache.
        (response) => {
          const data = format(response);

          console.debug("db response", response);

          if (firstRun) {
            firstRun = false;
            resolve(data);
          } else {
            client.setQueryData(queryKey, data);
          }
        },
        // Error handler rejects the promise on the first run.
        // We can't manually trigger an error in React Query, so on a subsequent runs we
        // invalidate the query so that it re-fetches and rejects if error persists.
        (error) => {
          console.error("db error", error);

          if (firstRun) {
            firstRun = false;
            reject(error);
          } else {
            client.invalidateQueries(queryKey);
          }
        }
      );
    });

    // Unsubscribe from an existing subscription for this `queryKey` if one exists
    // Then store `unsubscribe` function so it can be called later
    const queryHash = hashQueryKey(queryKey);
    unsubs[queryHash] && unsubs[queryHash]();
    unsubs[queryHash] = unsubscribe;

    return data;
  };
}

// Automatically remove Firestore subscriptions when all observing components have unmounted
client.queryCache.subscribe(({ type, query }) => {
  if (
    type === "observerRemoved" &&
    query.getObserversCount() === 0 &&
    unsubs[query.queryHash]
  ) {
    // Call stored Firestore unsubscribe function
    unsubs[query.queryHash]();
    delete unsubs[query.queryHash];
  }
});

// Format Firestore response
function format(response) {
  // Converts doc into object that contains data and `doc.id`
  const formatDoc = (doc) => ({ id: doc.id, ...doc.data() });
  if (response.docs) {
    // Handle a collection of docs
    return response.docs.map(formatDoc);
  } else {
    // Handle a single doc
    return response.exists() ? formatDoc(response) : null;
  }
}

// React Query context provider that wraps our app
export function QueryClientProvider(props) {
  return (
    <QueryClientProviderBase client={client}>
      {props.children}
    </QueryClientProviderBase>
  );
}

//// Subscription Management
// Subscribe to subscriptions data for a specific user
export function useSubscriptionsByUser(userId) {
  return useQuery(
    ["subscriptions", { userId }],
    createQuery(() =>
      query(collection(db, "subscriptions"), where("userId", "==", userId))
    ),
    { enabled: !!userId }
  );
}

// Create New Subscription
export function createSubscription(userId, subscriptionData) {
  return addDoc(collection(db, "subscriptions"), {
    ...subscriptionData,
    userId: userId, // Ensure the userId is included to link the subscription to the user
    createdAt: serverTimestamp(),
  });
}

/// Update Subscription
export function updatecreateSubscription(subscriptionId, subscriptionData) {
  // This function creates a new subscription document or updates an existing one
  return setDoc(
    doc(db, "subscriptions", subscriptionId),
    {
      ...subscriptionData,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

/// Delete Subscription
/// Delete Subscription - No changes needed
export function deleteSubscription(subscriptionId) {
  return deleteDoc(doc(db, "subscriptions", subscriptionId));
}

//////////// Trading Signals

/// get Signals for an array of items ///
export function useSignals(subscribedItemIds) {
  console.log("subs", subscribedItemIds);
  return useQuery(
    ["signals", subscribedItemIds],
    async () => {
      const validItemIds = subscribedItemIds.filter((id) => id !== undefined);
      if (subscribedItemIds.length === 0) return [];

      // Fetch signals for each subscribedItemId and wait for all to complete
      const signalsPromises = subscribedItemIds.map((subscribedItemId) => {
        const signalsQuery = query(
          collection(db, "signals"),
          where("itemId", "==", subscribedItemId)
        );
        return getDocs(signalsQuery);
      });

      const signalsSnapshots = await Promise.all(signalsPromises);
      const signals = signalsSnapshots.flatMap((snapshot) =>
        snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }))
      );

      return signals;
    },
    {
      enabled: subscribedItemIds.length > 0,
    }
  );
}

export function useSignalItem(itemId) {
  console.log("Subscribed Item ID", itemId);
  return useQuery(
    ["signals", itemId],
    async () => {
      // Check if itemId is valid to avoid unnecessary queries
      if (!itemId) return [];

      // Construct the query to fetch signals for the specific item
      const signalsQuery = query(
        collection(db, "signals"),
        where("itemId", "==", itemId)
      );
      const snapshot = await getDocs(signalsQuery);

      // Map through the documents and return the signals
      const signals = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));

      return signals;
    },
    {
      // The query will only run if itemId is truthy
      enabled: !!itemId,
    }
  );
}

/**
 * Hook to create a signal for a specific item.
 */
export function useCreateSignalForItem() {
  const queryClient = useQueryClient();
  const [error, setError] = useState(null);

  // Function to create a signal
  const createSignal = async ({ itemId, signal }) => {
    if (!itemId) throw new Error("Item ID is required to create a signal.");
    if (!signal) throw new Error("Signal data is required.");

    try {
      // Create the signal document with the specified structure
      const docRef = await addDoc(collection(db, "signals"), {
        itemId, // Item ID for the signal
        signal, // Signal message
        createdAt: serverTimestamp(), // Firestore timestamp for the creation time
      });

      // Optionally handle the created document, such as logging the new doc ID
      console.log("Signal created with ID: ", docRef.id);

      return docRef.id; // Returns the newly created signal's ID for further processing
    } catch (err) {
      setError(err);
      throw err; // Re-throw to allow handling by the caller
    }
  };

  // Use `useMutation` to handle the async operation with React Query
  const mutation = useMutation(createSignal, {
    // Invalidate signals queries to refresh data upon successful creation
    onSuccess: () => {
      queryClient.invalidateQueries(["signals"]);
    },
  });

  return { ...mutation, error };
}

/// Trigger Emails to Subscribers of Items/Strategies ////
// React Query Hook to Call Your Stripe Functionality API
export function useActiveSubscriptionCustomerEmails(itemId, options = {}) {
  const [customerEmails, setCustomerEmails] = useState([]);
  console.log("useActiveSubscriptionCustomerEmails itemId", itemId);
  console.log("getting here a");
  console;
  // First, use React Query to fetch active subscription customer IDs from your API
  const {
    data: customerIds,
    isLoading,
    isError,
  } = useQuery(
    ["activeSubscriptions", itemId],
    async () => {
      console.log("getting here b");
      // const response = await fetch(`http://localhost:3000/api/getActiveSubscriptionsForProduct?itemId=${itemId}`);
      const response = await fetch(
        `/api/getActiveSubscriptionsForProduct?itemId=${itemId}`
      );

      if (!response.ok) {
        throw new Error("Failed to fetch customer IDs");
      }
      const responseData = await response.json();
      console.log("Fetched customer IDs:", responseData);
      return responseData;
    },
    {
      ...options, // Spread the passed options
      enabled: !!itemId && options.enabled, // Combine the local condition with the `enabled` option passed in
    }
  );

  // Then, use useEffect to query Firestore for each customer ID to get their email
  useEffect(() => {
    if (customerIds && customerIds.length > 0) {
      const fetchEmails = async () => {
        const emails = await Promise.all(
          customerIds.map(async (customerId) => {
            const usersRef = collection(db, "users");
            const q = query(
              usersRef,
              where("stripeCustomerId", "==", customerId)
            );
            const querySnapshot = await getDocs(q);
            if (!querySnapshot.empty) {
              // Assuming each user has a unique Stripe customer ID
              const userData = querySnapshot.docs[0].data();
              return userData.email; // Assuming there's an 'email' field
            }
            return null;
          })
        );

        // Filter out any nulls in case some documents don't exist or don't have an email
        const filteredEmails = emails.filter((email) => email !== null);
        setCustomerEmails(filteredEmails);

        // Log the fetched and filtered emails
        console.log("Fetched customer emails:", filteredEmails);
      };

      fetchEmails().catch(console.error);
    }
  }, [customerIds]);

  return { customerEmails, isLoading, isError };
}
