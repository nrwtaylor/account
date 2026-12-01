import React, { useState, useEffect } from "react";
import { useRouter } from "next/router";
import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import Alert from "@mui/material/Alert";
import Divider from "@mui/material/Divider";
import Section from "components/Section";
import ReauthModal from "components/ReauthModal";

import SettingsNav from "components/SettingsNav";
import SettingsGeneral from "components/SettingsGeneral";
import SettingsPassword from "components/SettingsPassword";
import SettingsBilling from "components/SettingsBilling";
import SettingsReferrals from "components/SettingsReferrals";
import SettingsApiKey from "components/SettingsApiKey";

import { useAuth } from "util/auth";

function SettingsSection(props) {
  const router = useRouter();
  const auth = useAuth();
  const [formAlert, setFormAlert] = useState(null);
  const [reauthState, setReauthState] = useState({
    show: false,
  });
/*
  // Handle legacy URL routing
  useEffect(() => {
    const sectionMap = {
      general: 'account',
      password: 'security',
      billing: 'billing'
    };
    
    const hash = sectionMap[props.section];
    
    if (hash && props.section) {
      // Update URL to hash version
      router.replace(`/settings#${hash}`, undefined, { shallow: true });
      
      // Scroll to section after brief delay for render
      setTimeout(() => {
        document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    }
  }, [props.section, router]);
*/

useEffect(() => {
return;
  const sectionMap = {
    general: 'account',
    password: 'security',
    billing: 'billing'
  };
  
  const hash = sectionMap[props.section];
  
  // Only run if we have a legacy section param AND no hash in current URL
  if (hash && props.section && !router.asPath.includes('#')) {
    router.replace(`/settings#${hash}`, undefined, { shallow: true });
    
  setTimeout(() => {
      document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  }
}, [props.section]); // Remove router from deps

  const handleStatus = ({ type, message, callback }) => {
    if (type === "requires-recent-login") {
      setFormAlert(null);
      setReauthState({
        show: true,
        callback: callback,
      });
    } else {
      setFormAlert({
        type: type,
        message: message,
      });
    }
  };

  return (
    <Section
      bgColor={props.bgColor}
      size={props.size}
      bgImage={props.bgImage}
      bgImageOpacity={props.bgImageOpacity}
    >
      {reauthState.show && (
        <ReauthModal
          callback={reauthState.callback}
          provider={auth.user?.providers[0]}
          onDone={() => setReauthState({ show: false })}
        />
      )}
      
      <SettingsNav />
      
      <Container maxWidth="xs" sx={{ mt: 5 }}>
        {formAlert && (
          <Box sx={{ mb: 4 }}>
            <Alert severity={formAlert.type}>{formAlert.message}</Alert>
          </Box>
        )}

        {/* Account Settings Section */}
        <Box id="account" sx={{ mb: 6, scrollMarginTop: '100px' }}>
          <SettingsGeneral onStatus={handleStatus} />
        </Box>

        <Divider sx={{ my: 6 }} />

        {/* Security Section */}
        <Box id="security" sx={{ mb: 6, scrollMarginTop: '100px' }}>
          <SettingsPassword onStatus={handleStatus} />
        </Box>

<Divider sx={{ my: 6 }} />
<Box id="apikey" sx={{ mb: 6, scrollMarginTop: '100px' }}>
  <SettingsApiKey onStatus={handleStatus} />
</Box>

        <Divider sx={{ my: 6 }} />

        {/* Billing & Rewards Section */}
        <Box id="billing" sx={{ mb: 6, scrollMarginTop: '100px' }}>
          <SettingsBilling onStatus={handleStatus} />
</Box>
        <Divider sx={{ my: 6 }} />

        <Box id="referrals" sx={{ mb: 6, scrollMarginTop: '100px' }}>

            <SettingsReferrals onStatus={handleStatus} />
          </Box>

     {/*   </Box>*/}
      </Container>
    </Section>
  );
}

export default SettingsSection;
