import React from "react";
import Meta from "components/Meta";
import PricingSection from "components/PricingSection";
import StrategyCard from "components/StrategyCard";
import NonAuthThingCard from "components/NonAuthThingCard";
import InvitationsHeroSection from "components/InvitationsHeroSection";
import HeroSection2 from "components/HeroSection2";
import { Box } from "@mui/material";



// Use code 1STFREE to enjoy your first subscription for free. Explore our exciting features and exclusive perks—your adventure awaits
function InvitationsPage(props) {
  return (
    <>
      <Meta title="Invites" />





 <HeroSection2
        bgColor="classic"
        size="large"
        bgImage=""
        bgImageOpacity={1}
        title="Find an invite"
        subtitle="Finding an invite can be challenging, especially when staying engaged feels overwhelming. But don’t worry—we’ll watch for you! By keeping an eye on various platforms and social media, we’ll help you uncover those exclusive opportunities and ensure you don’t miss out on exciting events. Use code 1STFREE to enjoy your first subscription for free."
//        image="https://www.wealthfront.com/next/contenthash/next/automated_bond_portfolio/bond_etf_robot_arm.contenthash.f497efc741e72ef84144ce33aa267216c60be077.webp"
image="https://stackr.ca/images/invites.png"
        buttonText="Get Started"
        buttonColor="primary"
        buttonPath="/pricing"
      />


<NonAuthThingCard />

    </>
  );
}

export default InvitationsPage;
