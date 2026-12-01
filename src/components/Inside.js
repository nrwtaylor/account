import React, { useRef, useState, useEffect } from "react";
import ExpanderCollapser from "components/ExpanderCollapser";

//import TimeBug from "components/TimeBug";

import { InView } from "react-intersection-observer";

import { zuluTime, humanIsoAge } from "stack-js/src/util/time";

import { useAuth } from "./../util/auth.js";

import { Typography, Grid } from "@mui/material";

import InfoIcon from "@mui/icons-material/Info";
import Tooltip from "@mui/material/Tooltip";

import { red } from "@mui/material/colors";

import Message from "components/Message";
import ChipButton from "components/ChipButton";
import ChipTextTransformer from "components/ChipTextTransformer";

import Link from "next/link";

import { useTimeBug } from "./../util/TimeBugContext";
import { useLens } from "./../util/LensContext";

export default function Inside(props) {
  var { user, message, isVisible, token } = props;

  ///const [show, setShow] = useState();
  const { lens, count: lensCount, isModal } = useLens();

  const [countVisibleMessageCards, setCountVisibleMessageCards] = useState(0);

  const auth = useAuth();

  const userID = user === undefined ? auth.user.id : user.id;
  const [timeText, setTimeText] = useState();

  //  const [url, setUrl] = useState();

  const timeBugs = Array.from({ length: 10 }, (_, i) => i + 1); // Create 10 TimeBug components

  const { broadcast } = props;

  const { side } = props;

  var style = {
    color: "#ffffff",
    background: "#6f6f6f",
    borderRadius: "10px",
    marginBottom: "20px",
  };

  function daysBetween(timestamp1, timestamp2 = null) {
    // Parse the first ISO timestamp string into a Date object
    const date1 = new Date(timestamp1);

    // Use the current system time if the second timestamp is null or not provided
    const date2 = timestamp2 ? new Date(timestamp2) : new Date();

    // Calculate the difference in milliseconds
    const differenceInMilliseconds = date2 - date1;

    // Convert the difference from milliseconds to days
    const differenceInDays = Math.floor(
      differenceInMilliseconds / (1000 * 60 * 60 * 24)
    );

    return differenceInDays;
  }

  function formatTimestamp(isoTimestamp, precision) {
    const date = new Date(isoTimestamp); // Convert ISO timestamp to Date object

    let options;

    switch (precision) {
      case "milliseconds":
        options = {
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          fractionalSecondDigits: 3, // Millisecond precision
        };
        break;
      case "seconds":
        options = {
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        };
        break;
      case "minutes":
        options = {
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
        };
        break;
      case "hour":
        options = {
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
          hour: "2-digit",
        };
        break;
      case "day":
        options = {
          year: "numeric",
          month: "long", // or 'short' for abbreviated month names
          day: "2-digit",
        };
        break;
      case "week":
        // For week precision, we can format it as "Week X of YYYY"
        const weekNumber = Math.ceil((date.getDate() + 6 - date.getDay()) / 7);
        return `Week ${weekNumber} of ${date.getFullYear()}`;

      case "year":
        options = {
          year: "numeric",
          month: "long", // or 'short' for abbreviated month names
        };
        break;
      default:
        throw new Error(
          'Invalid precision specified. Use "milliseconds", "seconds", "minutes", or "year".'
        );
    }

    return date.toLocaleString(undefined, options);
  }

  // Example usage:
  //const isoTimestamp = '2023-10-05T14:48:00.123Z';
  //console.log('Milliseconds:', formatTimestamp(isoTimestamp, 'milliseconds'));
  //console.log('Seconds:', formatTimestamp(isoTimestamp, 'seconds'));
  //console.log('Minutes:', formatTimestamp(isoTimestamp, 'minutes'));
  //console.log('Year:', formatTimestamp(isoTimestamp, 'year'));

  const handleEnterView = () => {
    console.log("TimeBug Component is in view!");
    // Add your function call here
  };

  const handleLeaveView = () => {
    console.log("TimeBug Component is out of view!");
    // Add your function call here
  };

  useEffect(() => {
    setTimeText(humanIsoAge(message.createdAt));
    const timer2 = setInterval(() => {
      // console.log("tick")
      if (message === undefined || message === null) {
        return;
      }
      setTimeText(humanIsoAge(message.createdAt));
    }, 1000);
    // Clear timeout if the component is unmounted
    return () => clearTimeout(timer2);
  }, [message]);

  useEffect(() => {
    console.log("MessageCard", message);
  }, [message]);
  /*
  const handleThingReport = (value) => {
    console.log('TimeBug handleThingReport value', value);
if (onThingReport) {

onThingReport({filter:value});

}
    // You can perform any action with the reported value here
  };
*/
  // Message from Seller (private)
  const isMessageOwner =
    message && message.from === userID && auth.user.id === userID
      ? true
      : false;
  if (isMessageOwner) {
    style = {
      background: "#f0c135",
      borderRadius: "10px",
      color: "#000000",

      marginBottom: "20px",
    };
  }
  if (message && message.broadcast === "room") {
    style = { color: "blue" };
  }

  //if (message.from === 'system' && hideSystem)  {return null;}
  //if (message.subject === 'Price table updated.' && hidePriceUpdate)  {return null;}
  // Message to all from LadyBidwell (public)

  const handleClick = () => {
    //    alert('Button was clicked!');
  };

  const [index, setIndex] = useState();

  const {
    count,
    setCount,
    closestChildIndex,
    setClosestChildIndex,
    visibleIndexes,
    setVisibleIndexes,
  } = useTimeBug();
  /*
    useEffect(() => {
        setCount(count + 1);
        return () => {
            setCount(count - 1);
        };
    }, [setCount, count]);
*/

  const [cursorIndex, setCursorIndex] = useState();

  //const [rectBox, setRectBox] = useState();

  const [timeBugCount, setTimeBugCount] = useState(0);

  useEffect(() => {
    console.log("TimeBug visibleIndexes", visibleIndexes);
    //const sortedAscending = [...visibleIndexes].sort((a, b) => a - b);
    //const uniqueNumbers = [...new Set(visibleIndexes)];
    //console.log("TimeBug uniqueIndexes", uniqueNumbers);
    //setCursorIndex(uniqueNumbers[uniqueNumbers.length]);
    if (visibleIndexes.length == 1) {
      setCursorIndex(visibleIndexes[0]);
      return;
    }

    setCursorIndex(visibleIndexes[visibleIndexes.length - 2]);
  }, [visibleIndexes]);

  const [isInside, setIsInside] = useState(false);
  const targetRef = useRef(null);

  const [cursorPosition, setCursorPosition] = useState({ x: 0, y: 0 });

  /*
  useEffect(() => {
    const handleMouseMove = (event) => {
      setCursorPosition({ x: event.clientX, y: event.clientY });
    };

    // Add event listener for mouse movement
    window.addEventListener('mousemove', handleMouseMove);

    // Cleanup the event listener on component unmount
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, []);
*/

  useEffect(() => {
    const handleMouseMove = (event) => {
console.log("Inside MouseMove");
      setCursorPosition({ x: event.clientX, y: event.clientY });

      if (targetRef.current) {
        const rect = targetRef.current.getBoundingClientRect();
        setIsInside(
          event.clientX >= rect.left &&
            event.clientX <= rect.right &&
            event.clientY >= rect.top &&
            event.clientY <= rect.bottom
        );
      }
    };

    // Add event listener for mouse movement
    window.addEventListener("mousemove", handleMouseMove);

    // Cleanup the event listener on component unmount
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
    };
  }, []);

  useEffect(() => {
    console.log("TimeBug cursorIndex", cursorIndex);
  }, [cursorIndex]);

  useEffect(() => {
    console.log("TimeBug count", count);
    // Watch count.
    // Because there can only be one.

    if (count === 0) {
      //setShow(true);
      //        setCount((i) => i + 1); // Increment count when in view
    }

    if (count > 1) {
      //setShow(false);
      //setCount((i) => (i > 0 ? i - 1 : 0)); // Decrement count when not in view, but not below zero
    }
  }, [count]);

  useEffect(() => {
    console.log("TimeBug i", visibleIndexes);
  }, [visibleIndexes]);

  useEffect(() => {
    if (isInside == null) {
      return;
    }

if (props?.onThingReport) {

props.onThingReport({isInside:isInside});

}


    if (show === false && isInside === true) {

//if (props?.onThingReport) {

//props.onThingReport("inside");

//}

      setShow(true);
      setTimeBugCount((i) => i + 1); // Increment count when in view

      //             setCount((i) => i + 1); // Increment count when in view
    }

    if (show === true && isInside === false) {
      setShow(false);
      setTimeBugCount((i) => i - 1); // Increment count when in view
    }
  }, [isInside]);

  function handleInViewChange(inView, entry) {
    console.log("TimeBug handleInViewChange", inView, entry);

    if (inView) {
      // setCount((i) => i + 1); // Increment count when in view
      //if (index == null) {setIndex(count);}

      setCount((prevCount) => {
        const newCount = prevCount + 1; // Increment count when in view
        if (index == null) {
          console.log("TimeBug setIndex newCount", newCount);
          setIndex(newCount); // Set index to new count if index is null

          setVisibleIndexes((prevIndexes) => {
            if (!prevIndexes.includes(newCount)) {
              return [...prevIndexes, newCount];
            }
            return prevIndexes;
          });
        } else {
          setVisibleIndexes((prevIndexes) => {
            if (!prevIndexes.includes(index)) {
              return [...prevIndexes, index];
            }
            return prevIndexes;
          });
        }
        return newCount; // Return the new count
      });
    } else {
    }

    if (inView) {
      setTimeBugCount((i) => i + 1); // Increment count when in view
    } else {
      setTimeBugCount((i) => (i > 0 ? i - 1 : 0)); // Decrement count when not in view, but not belo>
    }

    //   if (inView) {
    //     setClosestChildIndex(index);
    //   }

    console.log("TimeBug index", index);
    if (!inView) {
      // Remove the index from the visibleIndexes array if it goes out of view
      setVisibleIndexes((prevIndexes) =>
        prevIndexes.filter((i) => i !== index)
      );
    }
  }

  const [show, setShow] = useState();
  /*
const t = "First read " + daysBetween(message?.firstReadAt) + ' days ago. ' + (
(daysBetween(message?.firstReadAt) !== daysBetween(message?.lastReadAt)) && ('Last read '+daysBetween(message?.lastReadAt) + ' days ago.')
);
*/

  const firstReadDays = daysBetween(message?.firstReadAt);
  const lastReadDays = daysBetween(message?.lastReadAt);

  const t =
    `First read ${firstReadDays} days ago.` +
    (firstReadDays !== lastReadDays
      ? ` Last read ${lastReadDays} days ago.`
      : "");

  useEffect(() => {
    if (isModal) {
      return;
    }

    setShow(cursorIndex === index);
  }, [index, cursorIndex, isModal]);

  //  const show = cursorIndex === index;
  const isoTimestamp = zuluTime();
  const [isHovered, setIsHovered] = useState(false);
  const debugFlag = true;
  return (
    <>
      <InView
        as="div"
        onChange={(inView, entry) => handleInViewChange(inView, entry)}
      >
        {/*{JSON.stringify(cursorPosition, null, 2)}
{isInside ? "INSIDE" : "OUTSIDE"}*/}
        <div ref={targetRef}>
          {!show && <>'INSIDE'</>}

          {/*COUNT {count}<br/>*/}
          {show && (
            <>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "8px",
                }}
              >
                {/*              
          INDEX {index}
          <br />
          TIMEBUGCOUNT {timeBugCount}
          <br />
          {JSON.stringify(visibleIndexes)}
          <br />
*/}
                {message && message.at && (
                  <>
                    {formatTimestamp(message.at, "day")}

                    <Tooltip title={t} arrow>
                      <InfoIcon
                        style={{
                          color: "#757575",
                          cursor: "pointer",
                          fontSize: "16px",
                        }}
                      />
                    </Tooltip>

                    {["Copy", "Goto now", "Signal"].map((chipText) => {
                      return (
                        <>
                          <ChipButton
                            thing={{ subject: message.subject }}
                            agentInput={{ text: chipText }}
                            token={token}
                          />
                        </>
                      );
                    })}
                  </>
                )}
                <ChipTextTransformer />
              </div>
            </>
          )}
        </div>
      </InView>
    </>
  );
}
