import React from "react";
import Link from "next/link";
import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import Tabs from "@mui/material/Tabs";
import Tab from "@mui/material/Tab";
import { useRouter } from "next/router";

function SettingsNav(props) {
  const router = useRouter();
  
  // Get current hash or map legacy section
  const getCurrentSection = () => {
    if (router.asPath.includes('#')) {
      return router.asPath.split('#')[1];
    }
    // Map legacy sections
    const sectionMap = {
      general: 'account',
      password: 'security',
      billing: 'billing',
      referrals: 'referrals'
    };
    return sectionMap[router.query.section] || 'account';
  };

  const currentSection = getCurrentSection();

  return (
    <Container maxWidth="xs">
      <Box sx={{ borderBottom: 1, borderColor: "divider" }}>
        <Tabs value={currentSection} textColor="secondary" indicatorColor="secondary">
          <Tab
            label="Account"
            value="account"
            component="a"
            href="#account"
          />
          <Tab
            label="Security"
            value="security"
            component="a"
            href="#security"
          />
          <Tab
            label="Billing"
            value="billing"
            component="a"
            href="#billing"
          />
          <Tab
            label="Referrals"
            value="referrals"
            component="a"
            href="#referrals"
          />


        </Tabs>
      </Box>
    </Container>
  );
}

export default SettingsNav;
