import React, { useState, useEffect } from "react";

import MessageCards from "components/MessageCards";
import NowBug from "components/NowBug";

// Need to figure out how to import ThingReact components here.

function ThingList(props) {
  const { name, signal, hasMoreThanOne, userSubscription } = props;

  return (
    <>
      <NowBug
        userSubscription={userSubscription}
        signal={signal}
        token={signal?.token}
      />
    </>
  );
}

export default ThingList;
