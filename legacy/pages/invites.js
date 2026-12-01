import React from "react";
import Meta from "components/Meta";
import InviteCards from "components/InviteCards";
import HeroSection2 from "components/HeroSection2";
import { Box } from "@mui/material";

import ValuePropositionSection from "components/ValuePropositionSection";

function InvitationsPage(props) {
  return (
    <>
      <Meta title="Invites" />
      <HeroSection2
        bgColor="classic"
        size="small"
        bgImage=""
        bgImageOpacity={1}
        title="Find an invite"
        subtitle="Get notified about events, drops, and updates you care about. Use code 1STFREE for your first subscription free."
      />
      <ValuePropositionSection />
      <InviteCards />
    </>
  );
}

export default InvitationsPage;
