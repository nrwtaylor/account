import React from "react";
import Meta from "components/Meta";
import Container from "@mui/material/Container";
import ContactSection2 from "components/ContactSection2";
import Box from '@mui/material/Box';
import DiscordLinkButton from "components/DiscordLinkButton";

function ContactPage(props) {
  return (
    <>
      <Meta title="Contact" />
      <Container maxWidth="sm">
        <Box sx={{ py: 8 }}>
          <ContactSection2
            bgColor="default"
            size="medium"
            bgImage=""
            bgImageOpacity={1}
            title="Contact Us"
            subtitle=""
            buttonText="Send message"
            buttonColor="primary"
            showNameField={true}
          />
          
          <Box sx={{ display: 'flex', justifyContent: 'center', width: '100%', mt: 4 }}>
            <DiscordLinkButton />
          </Box>
        </Box>
      </Container>
    </>
  );
}

export default ContactPage;
