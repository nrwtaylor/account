import React from "react";
import Meta from "components/Meta";
import FeaturesSection2 from "components/FeaturesSection2";
import FeaturesSection3 from "components/FeaturesSection3";
import FeaturesSection4 from "components/FeaturesSection4";
import FeaturesSection from "components/FeaturesSection";
import UserSubscriptions from "components/UserSubscriptions";
import { useAuth, requireAuth } from "util/auth";


function SubscriptionsPage(props) {
  return (
    <>
<UserSubscriptions />
    </>
  );
}

export default requireAuth(SubscriptionsPage);
