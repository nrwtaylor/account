import React, { useState, useEffect } from "react";

//import {Web} from "thing-react";

import { v4 as uuidv4 } from 'uuid';

import Container from "@mui/material/Container";
import Grid from "@mui/material/Grid";
import Card from "@mui/material/Card";
import CardActionArea from "@mui/material/CardActionArea";
import CardMedia from "@mui/material/CardMedia";
import CardContent from "@mui/material/CardContent";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import Section from "components/Section";
import SectionHeader from "components/SectionHeader";
import { useItemsByOwner, useItems } from "util/db"; // Ensure this is correctly imported
import {
  CardHeader,
  Box,
  IconButton,
  Divider,
  useMediaQuery,
  useTheme,
  Skeleton,
} from "@mui/material";
import Link from "next/link";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import graph from "./../images/graph.png";
import QuantConnectAPIComponent from "./QuantConnectAPIComponent";
import SubscribeButton from "./SubscribeButton";
import PageLoader from "./PageLoader";
import { useAuth } from "util/auth";
import HeroSection2 from "./HeroSection2";
import { useRouter } from "next/router";

import ExpanderCollapser from "./ExpanderCollapser"; // Adjust the import path as

import Image from "./Image";

import { apiRequest } from "util/util";

import { useStripe } from "util/StripeContext";

//import { zuluTime } from "stack-js/src/util/time";
import { zuluTime, humanIsoAge } from "stack-js/src/util/time";

//import { readToken } from "stack-js/src/util/stack";

const { jwtDecode } = require("jwt-decode");

import {
  getThing,
  createThing,
  getThings,
  getWebJson,
} from "stack-js/src/util/database";

import useThing from "stack-js/src/useThing";
//import useSnapshot from "stack-js/src/useSnapshot";

import useThings from "stack-js/src/useThings";

// Refactor to imported thing-react libray.

import ThingRender from "components/ThingRender";

const apiPrefix = process.env.NEXT_PUBLIC_STACK_AUTH_DOMAIN;

function readToken(jwtToken) {
  if (jwtToken == null) {
    return {
      id: null,
      refreshedAt: null,
      expiresAt: null,
      isValidToken: false,
    };
  }

  //console.log("jwtToken", jwtToken);

  const t = jwtDecode(jwtToken);
  //    console.log("useToken readToken t", t);
  //    console.log("Token setExpiresAt", t.exp);
  return {
    id: t.id,
    refreshedAt: t.iat,
    expiresAt: t.exp,
    //    isValidToken: checkToken(t),
  };
}

function GetPrior(props) {
  //  const { userSubscriptions, products, loading, error } = useStripe();
  //  const {products, loading, error:errorStripe } = useStripe();

  // Do this until able to bring hooks in (useSnapshot, useThing etc)
  // But get it up and going first.
  //const things = useThings();

  const [snapshot, setSnapshot] = useState();

const [collatedSnapshot, setCollatedSnapshot] = useState();

  const [thingReport, setThingReport] = useState();

  const [thing, setThing] = useState();
  const [things, setThings] = useState();

  const datagram = {};

  const router = useRouter();
  const theme = useTheme();

  const matchesSM = useMediaQuery(theme.breakpoints.down("sm"));

  //const { data: items, isLoading, error } = useItems();
  const { signal, agentInput } = props;

  let item = null;

  if (signal.id) {
    item = { ...signal, itemId: signal.id };
  }

  if (signal.itemId) {
    item = { ...signal, itemId: signal.itemId };
  }



  useEffect(() => {
    console.log("SignalCard signal", signal);
    console.log("ThingCard signal token", signal?.token);
    console.log("ThingCard signal readToken token", readToken(signal?.token));
    // Develop.

    if (signal?.id == null) {
      return;
    }
    if (signal?.token == null) {
      return;
    }

getMore(signal);

  }, [signal]);

  const [count, setCount] = useState(0);

function getMore(signal, count = 0) {
    const requestUuid = signal?.id;
    const token = null;

    const stackPrefix = "https://stackr.ca";
    const testToken = signal?.token ? signal?.token : "";
    console.log("ThingCard testToken", testToken);
    const startTime = new Date();
    // was apiPrefix

const windowSize = 500;

const initialPriorOffset = 5

let modifier = "-events-now-offset-5-window-500-direction-prior"

if (count < 0) {

modifier = "-events-now-offset-" + windowSize * (-1 * count) + "-window-" + windowSize + "-direction-prior";

}

if (count > 0) {

modifier = "-events-now-offset-" + windowSize * count + "-window-" + windowSize + "-direction-post";

}


//setCount(prevCount => prevCount + 1);

    const url = stackPrefix + "/snapshot/" + signal?.id + "/" + "hey"+ modifier+".json";

    console.log("ThingCard url", url);

//setThingReport({thingReport:{}});

    getWebJson(url, testToken)
      .then((result) => {
        console.debug("ThingCard getSnapshot result", url, result);
        if (!result) {
          return true;
        }

        if (result && result.thingReport === false) {
          // No thing report. Do not update snapshot.
          return false;
        }

        if (result && result.thingReport && result.thingReport.snapshot) {
          setSnapshot(result.thingReport.snapshot);
          setThingReport(result);
        } else {
          // Failback situation where thingReport format not found.
          // Like the direction snapshot.json
          setSnapshot(result);
          setThingReport({ thingReport: { snapshot: result } });
        }

        return result;
      })
      .catch((error) => {
        console.error("ThingCard getWebJson error", error);
        //        setFlag("yellow");
        return { error };
      });

    getThing(
      { uuid: requestUuid, to: apiPrefix + "/api/browndog" },
      signal.token
    )
      .then((r) => {
        console.log("getThing r data", r.data);

        const thing = r.data.thing;

        console.log("getThing thing", thing);

        if (thing === false) {
          console.log("getThing false thig");
          createThing(
            "http://localhost/api/browndog",
            {
              subject: "signal",
              agentInput: {
                item: { itemId: signal?.itemId },
                token: signal?.token,
              },
            },
            signal?.token
          )
            .then((r) => {
              console.log("createThing r", r);
              setThing(r.thing);

              console.log("createThing r", r);
              console.log("createThing r thing", r.thing);
            })
            .catch((e) => {
              console.error("createThing error", e);
            });
          return;
        }

        setThing(thing);
      })
      .catch((e) => {
        console.error("e", e);
      });
//  }, [signal]);
}
  useEffect(() => {
if (snapshot == null) {return;}

if (snapshot?.events == null) {

setCollatedSnapshot(snapshot);
return;

}
    console.log("ThingCard mergeEvents snapshot", snapshot);

/*
const snapshotEvents = snapshot.events.map(event => ({
  ...event,
  uuid: uuidv4(),
  snapshotAt: zuluTime(),
}));
*/

const snapshotEvents = snapshot.events;



//setCollatedSnapshot(snapshot);
//return;



  const updateCollatedSnapshot = () => {


    setCollatedSnapshot((prevSnapshot) => {
//console.log("ThingCard prevSnapshot", prevSnapshot);
/*
      const collatedEvents = [
        ...(prevSnapshot?.events || []),
        ...(snapshotEvents || [])
      ];
*/

const prevEvents = Array.isArray(prevSnapshot?.events) ? prevSnapshot.events : [];
      const collatedEvents = [
        ...prevEvents,
        ...(Array.isArray(snapshotEvents) ? snapshotEvents : [])
      ];


      return {
        ...prevSnapshot,
        events: collatedEvents,
        refreshedAt: snapshot.refreshedAt,
merp:"flerp",
      };
    });

  };

  // Call the function to update the collated snapshot
  updateCollatedSnapshot();


  }, [snapshot]);


useEffect(()=>{

console.log("ThingCard collatedSnapshot", collatedSnapshot);

}, [collatedSnapshot]);

  const handleCardClick = (item) => {
    if (item?.name == null) {
      return;
    }
    console.log("ThingCard item", item);

    const url = `/strategies/${
      item.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") +
      "-" +
      item.itemId.substring(0, 4).toLowerCase()
    }`;
    router.push(url);
  };

  // State to manage sort direction
  const [sortDirection, setSortDirection] = useState("asc"); // 'asc' or 'desc'

  useEffect(() => {
    console.log("SignalCard signal", signal);
  }, [signal]);

  const [loading, setLoading] = useState(false);




const handleGetMore = () => {
setLoading(true);

getMore(signal,count);

setCount(prevCount => prevCount + 1);

setLoading(false);


}


  // Function to decrement the count by 1 using the previous state
  const decrementCount = () => {
    setCount(prevCount => {
      if (prevCount > 0) {
        return -1;
      } else {
        return prevCount -1;
      }
    });
  };


const handleGetPrior = () => {
setLoading(true);

getMore(signal,count);

//setCount(prevCount => prevCount - 1);
decrementCount();
setLoading(false);


}


// Experimental;
return (<>HEY</>);

if (thingReport == null) {
return (<>Loading thing report.{' '}{(zuluTime())}</>);
}

  if (snapshot == null) {
    //return (<>MERP</>);

    return (
      <Box sx={{ width: "100%", height: "100px" }}>
        <Skeleton
          variant="rectangular"
          width="100%"
          height="100%"
          animation="wave" // This gives it a gentle flashing effect
          sx={{ bgcolor: "grey.300" }} // You can customize the background color
        />
      </Box>
    );
  }

  if (item?.itemId == null) {
    console.error("ThingCard No itemId");
    return (
      <>
        <pre>No item ID provided</pre>
      </>
    );
  }

  if (agentInput?.flavour === "text") {
    return "OK";
  }

if (agentInput?.onlyImage) {

return (<>

              <Image
                token={signal?.token}
                imageUri={"https://stackr.ca/images/" + item?.itemId + ".png"}
              />


</>);

}


  return (
<>
        {thingReport?.thing?.createdAt}
        {/*ThingRender*/}

      <button onClick={handleGetPrior} disabled={loading}>
        {loading ? 'Loading...' : 'Get Prior (experimental)'}
      </button>
{/*{count}*/}



      <button onClick={handleGetMore} disabled={loading}>
        {loading ? 'Loading...' : 'Get More (experimental)'}
      </button>
{count}
</>
  );
}

export default GetPrior;
