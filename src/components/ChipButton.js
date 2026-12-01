import React, { useState, useRef, useEffect } from "react";

import { chipStyle, hoverStyle } from "util/styles";

import { extractUuid, removeLastTokensIfUrl } from "stack-js/src/util/text.js";

import { zuluTime } from "stack-js/src/util/dateline.js";

import { useThing, useThingWatcherByUuid } from "./../util/ThingContext";

const apiPrefix = process.env.NEXT_PUBLIC_STACK_AUTH_DOMAIN;

function toSnakeCase(spaceDelimitedString) {
  // Split the string by spaces
  const words = spaceDelimitedString.split(" ");

  // Convert each word to lowercase and join with underscores
  const snakeCaseString = words.map((word) => word.toLowerCase()).join("_");

  return snakeCaseString;
}


const calculateReminderDays = (eventDateString) => {
  if (!eventDateString) return null; // Can't set reminder without event date
  
  const eventDate = new Date(eventDateString);
  const today = new Date();
  
  // Clear time components for accurate day calculation
  today.setHours(0, 0, 0, 0);
  eventDate.setHours(0, 0, 0, 0);
  
  const daysUntilEvent = Math.ceil((eventDate - today) / (1000 * 60 * 60 * 24));
  
  // If event is today or in the past, don't set reminder
  if (daysUntilEvent <= 1) return null;
  
  // If event is 2-7 days away, remind 1 day before
  if (daysUntilEvent <= 7) return daysUntilEvent - 1;
  
  // If event is 8-14 days away, remind 3 days before
  if (daysUntilEvent <= 14) return 3;
  
  // If event is more than 14 days away, remind 7 days before
  return 7;
};


const ChipButton = ({ uuid, agentInput, onClick, token, onThingUpdate, message }) => {
  const [isHovered, setIsHovered] = useState(false);
  const [nowTag, setNowTag] = useState();
  const chipButtonRef = useRef(null);
  
  const { updateVariables, things } = useThing();

const thing = useThingWatcherByUuid(uuid);
const subscriptionThing = things.get(extractUuid(thing?.subject));


//const thing = things.get(uuid);
useEffect(()=>{

//alert("ChipButton " + JSON.stringify(thing, null, 2))
console.log("ChipButton thing change", uuid, thing?.variables) 
}, [thing])
  const updateVariable = async (subject, variableName, value = null) => {
    try {
/*
      const updates = {
        [variableName]: {
[variableName]: value,
          [variableName + "At"]: zuluTime(),
        },
      };
*/

    // Special case for alert - don't double-wrap it
    const updates = variableName === 'alert' 
      ? { alert: value }
      : {
          [variableName]: {
            [variableName]: value,
            [variableName + "At"]: zuluTime(),
          },
        };


//const u = {...thing?.variables, ...updates}
const u = updates;
//alert(JSON.stringify(u,null,2))
      console.log('ChipButton: Updating variable', { uuid, variableName, updates });

      const updatedThing = await updateVariables(uuid, u, token);

      console.log('ChipButton: Update successful', updatedThing);

//      if (onThingUpdate) {
//        onThingUpdate(updatedThing);
  //    }

      return updatedThing;
    } catch (e) {
      console.error('ChipButton: Update failed', e);
      alert('Update failed: ' + e.message);
      throw e;
    }
  };

  const isActive = () => {
if (!thing) return false;
    const snakeCase = toSnakeCase(agentInput?.text);
//    return thing?.variables?.[snakeCase] !== undefined;

  // Special case for reminder - check if alert is set
  if (agentInput?.text.toLowerCase() === "reminder") {
    return thing?.variables?.alert?.eventDaysAway?.enabled === true;
  }

  // Convert to explicit boolean
  return !!thing?.variables?.[snakeCase]?.[snakeCase];

  };

  function extractDate(text) {
    if (typeof text !== "string") {
      console.log(text);
      console.error("not a string");
      return null;
    }

    const d = new Date(text);
    return d;
  }

 // const [buttonText, setButtonText] = useState(agentInput?.text);


const [buttonText, setButtonText] = useState(() => {
  // Special case for Reminder - show days if active
  if (agentInput?.text.toLowerCase() === "reminder" && 
      thing?.variables?.alert?.eventDaysAway?.enabled) {
    const days = thing.variables.alert.eventDaysAway.days;
    return `${days} day reminder`;
  }
  return agentInput?.text;
});

useEffect(() => {
  if (agentInput?.text.toLowerCase() === "reminder") {
    if (thing?.variables?.alert?.eventDaysAway?.enabled) {
      const days = thing.variables.alert.eventDaysAway.days;
      setButtonText(`${days} day reminder`);
    } else {
      setButtonText("Reminder");
    }
  }
}, [thing?.variables?.alert?.eventDaysAway, agentInput?.text]);

  const copyToClipboard = (text) => {
//alert(JSON.stringify(message))
    navigator.clipboard
      .writeText(message.subject)
//      .writeText(thing.subject)
      .then(() => {
        console.log("Text copied to clipboard");

        setTimeout(() => {
          setButtonText(agentInput?.text);
        }, 2000);
      })
      .catch((err) => {
        console.error("Failed to copy: ", err);
      });
  };

  const applyTextLens = (text) => {
    onClick("hey");
  };

  function getNearestFutureDate(isoStrings) {
    const futureDates = isoStrings
      .map((dateString) => new Date(dateString))
      .filter((date) => date > new Date());

    const sortedDates = futureDates.sort((a, b) => a - b);

    const nearestDate =
      sortedDates.length > 0 ? sortedDates[0].toISOString() : null;

    return {
      datelines: sortedDates.map((date) => date.toISOString()),
      dateline: nearestDate,
    };
  }

  const calculateDistance = (tag) => {
    const dateLink = document.querySelector('a[name="' + tag + '"]');
    
    if (chipButtonRef.current && dateLink) {
      const chipButtonRect = chipButtonRef.current.getBoundingClientRect();
      const dateLinkRect = dateLink.getBoundingClientRect();

      const distance = Math.abs(chipButtonRect.top - dateLinkRect.top);

      console.log('Distance to <a name="date">:', distance);
    } else {
      console.error('ChipButton or <a name="date"> not found in the DOM.');
    }
  };

  useEffect(() => {
    return;

    if (nowTag == null) {
      return;
    }
    if (nowTag?.original == null) {
      return;
    }

    console.log("ChipButton nowTag original", nowTag.original);
    calculateDistance(nowTag.original);

    window.addEventListener("scroll", calculateDistance);

    return () => {
      window.removeEventListener("scroll", calculateDistance);
    };
  }, [nowTag]);

  function navigateToClosestMatch(inputString) {



    const nameTags = document.querySelectorAll("a[name]");
    const textArray = Array.from(nameTags, (element) => element.name);

    console.log(textArray);

    const tags = textArray.map((n) => {
      console.log(n);
      const date = extractDate(n);
      return { date, original: n };
    });

    console.log("tags", tags);

    const now = new Date();
  const nowTime = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const futureTags = tags
      .filter((tag) => tag.date > nowTime)
      .sort((a, b) => a.date - b.date);
      





    const nearestFutureTag = futureTags.length > 0 ? futureTags[0] : null;

    console.log("nearestFutureTag", nearestFutureTag);

    if (nearestFutureTag) {
      console.log("Nearest future date:", nearestFutureTag.date);
      console.log("Original tag:", nearestFutureTag.original);

      setNowTag(nearestFutureTag);

      setTimeout(() => {
        setButtonText(agentInput?.text);
      }, 2000);

      const anchor = document.querySelector(
        'a[name="' + nearestFutureTag.original + '"]'
      );
      if (anchor) {
        anchor.scrollIntoView({ behavior: "smooth" });
      } else {
        console.log("Anchor tag not found.");
      }
    } else {
      console.log("No future dates found.");
    }
  }

  const gotoNow = (text) => {
    console.log("ChipButton ", text);
    const matchText = "merp";
    navigateToClosestMatch(matchText);
  };

  const buttonVariable = async (text, command, value = null) => {
    const snakeCase = toSnakeCase(command);
    await updateVariable(text, snakeCase, value);
  };

  const handleClick = async (e) => {
    e.preventDefault();

    if (agentInput?.text.toLowerCase() === "copy") {
      setButtonText("Copying");
      copyToClipboard(agentInput?.text);
    }

    if (agentInput?.text.toLowerCase() === "goto now") {
      setButtonText("Hang on");
      gotoNow(agentInput?.text);
    }

    if (agentInput?.text.toLowerCase() === "not event") {
      setButtonText("Noting");
      await buttonVariable(thing.subject, "not event");
      setButtonText("Not event");
    }

    if (agentInput?.text.toLowerCase() === "not test") {
      setButtonText("Taking note");
      await buttonVariable(thing.subject, "not test");
      setButtonText("Not test");
    }

    if (agentInput?.text.toLowerCase() === "flag") {
  const currentSignalState = thing?.variables?.flag?.flag ?? false;
      setButtonText("Flagging");
      await buttonVariable(thing.subject, "flag", !currentSignalState);

      setTimeout(() => {
        setButtonText('Flag');
      }, 2000);
    }

    if (agentInput?.text.toLowerCase() === "signal") {
      setButtonText("Signalling");
      const currentSignalState = thing?.variables?.signal?.signal ?? false;
      await buttonVariable(thing.subject, "signal", !currentSignalState);

      setTimeout(() => {
        setButtonText('Signal');
      }, 2000);
    }




if (agentInput?.text.toLowerCase() === "reminder") {
  const isCurrentlyActive = thing?.variables?.alert?.eventDaysAway?.enabled === true;
  
  const reminderDays = calculateReminderDays(message?.at);
  
  if (reminderDays === null) {
    setButtonText("Event too soon");
    setTimeout(() => {
      setButtonText("Reminder");
    }, 2000);
    return;
  }
  
  if (isCurrentlyActive) {
    // Turn off reminder - preserve other alerts
    setButtonText("Removing");
    const existingAlert = { ...thing.variables.alert };
    delete existingAlert.eventDaysAway;
    
    // If no other alerts remain, set to null
    const hasOtherAlerts = Object.keys(existingAlert).some(
      key => !['enabled', 'updatedAt', 'alertType'].includes(key)
    );
    
    await updateVariable(thing.subject, "alert", hasOtherAlerts ? {
      ...existingAlert,
      updatedAt: new Date().toISOString()
    } : null);
  } else {
    // Turn on reminder with calculated days
    setButtonText(`Setting ${reminderDays}d`);
    const existingAlert = thing?.variables?.alert || {};
    const alertConfig = {
      ...existingAlert,
      enabled: true,
      updatedAt: new Date().toISOString(),
      alertType: existingAlert.alertType || "event",
      eventDaysAway: {
        enabled: true,
        days: reminderDays,
        operator: "lte",
      }
    };
    await updateVariable(thing.subject, "alert", alertConfig);
  }
  
  setTimeout(() => {
    setButtonText("Reminder");
  }, 2000);
}


  };

  return (
    <div
      ref={chipButtonRef}
      style={{
        ...chipStyle,
        ...(isHovered ? hoverStyle : {}),
        ...(isActive() ? {
          backgroundColor: '#4CAF50',
          color: 'white',
          fontWeight: 'bold',
        } : {}),
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={handleClick}
    >
      {buttonText}
    </div>
  );
};

export default ChipButton;
