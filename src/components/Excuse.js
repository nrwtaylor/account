import React, { useEffect, useState } from "react";
import MessageCard from "./MessageCard.js";
import { sortByISOAt } from "stack-js/src/util/array";

import VisibilityWrapper from "./VisibilityWrapper";
import ExpanderCollapser from "./ExpanderCollapser";

import { lens, useLens } from "./../util/LensContext";

import TimeBug from "./TimeBug.js";

import { zuluTime, humanIsoAge } from "stack-js/src/util/time";
import {
  stripHtml
} from "stack-js/src/util/html.js";

import {
  conditionMessage,
} from "stack-js/src/util/text.js";


const excuses = [
    "I can't come to the meeting because my cat is having a bad hair day.",
    "I'm running late because I accidentally put my shoes on the wrong feet.",
    "I can't make it because I just realized my goldfish is a time traveler.",
    "I'm stuck in traffic caused by a parade of llamas on the highway.",
    "I can't attend because my neighbor's pet rock is having an identity crisis.",
    "I'm unable to join because I just discovered that my toaster is plotting against me.",
    "I can't come because I was abducted by aliens who wanted to learn about my sock collection.",
    "I'm in a bit of a pickle; my pet parrot has taken over my computer and is refusing to let me work.",
    "I can't make it because I accidentally turned my house into a portal to another dimension.",
    "I'm really sorry, but I just found out that my refrigerator is actually a sentient being and it needs my help to escape from the kitchen."
];



const Excuse = (props) => {

const [message, setMessage] = useState();

const intervalTime = 2000; // Interval time in milliseconds


   const [index2, setIndex2] = useState(0);

 useEffect(() => {
        if (excuses.length === 0) return;

        const intervalId = setInterval(() => {
            setIndex2(prevIndex => (prevIndex + 1) % excuses.length);
        }, intervalTime);

        return () => clearInterval(intervalId);
    }, [excuses, intervalTime]);


return (<>{excuses[index2]}</>)

};

export default Excuse;
