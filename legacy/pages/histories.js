import React from "react";
import Meta from "components/Meta";
import PricingSection from "components/PricingSection";
import StrategyCard from "components/StrategyCard";
import StrategiesHeroSection from "components/StrategiesHeroSection";
import HeroSection2 from "components/HeroSection2";
import { Box } from "@mui/material";

function StrategiesPage(props) {
  return (
    <>
      <Meta title="Strategies" />





 <HeroSection2
        bgColor="classic"
        size="large"
        bgImage=""
        bgImageOpacity={1}
        title="Classic Portfolio"
        subtitle="This landing page is perfect for showing off your awesome product and driving people to sign up for a paid plan."
        image="https://www.wealthfront.com/next/contenthash/next/automated_bond_portfolio/bond_etf_robot_arm.contenthash.f497efc741e72ef84144ce33aa267216c60be077.webp"
        buttonText="Get Started"
        buttonColor="primary"
        buttonPath="/pricing"
      />




<StrategyCard />
    </>
  );
}

export default StrategiesPage;
