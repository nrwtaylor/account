import React, { createContext, useContext, useState, useEffect } from 'react';

import { readToken } from "stack-js/src/util/token";
import { apiRequest } from "util/util";


import { useAuth } from 'util/auth';


const BASE_URL = "https://stackr.ca";
const SubscriberContext = createContext();

export const SubscriberProvider = ({ children }) => {
  const [token, setToken] = useState();
  const [apiKey, setApiKey] = useState(null);


  const  auth  = useAuth(); // Destructure authChecked


  useEffect(() => {
if (auth == null) {return;}
    fetchKey();
  }, [auth]);

  const fetchKey = async () => {
//    setLoading(true);
//    setError(null);

console.log("SubscriberContext auth.user.uid", auth?.user?.uid);


    try {
      const response = await apiRequest("api/greywolf/getSubscriberApiKey", "POST", {
        subscriber: auth.user.uid,
      });
      setApiKey(response.apiKey || null);
    } catch (err) {
 //     setError(err.message || "Failed to load API key");
    } finally {
//      setLoading(false);
    }
  };


  return (
    <SubscriberContext.Provider value={{ token, setToken, apiKey }}>
      {children}
    </SubscriberContext.Provider>
  );
};

export const useSubscriber = () => {
  return useContext(SubscriberContext);
};
