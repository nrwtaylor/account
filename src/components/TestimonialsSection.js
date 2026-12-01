import React from "react";
import Container from "@mui/material/Container";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import Section from "components/Section";
import Link from "next/link";

function TestimonialsSection(props) {
  return (
    <Section
      bgColor={props.bgColor}
      size={props.size}
      bgImage={props.bgImage}
      bgImageOpacity={props.bgImageOpacity}
    >
      <Container maxWidth="sm">
        <Box sx={{ textAlign: "center" }}>
          <Typography variant="h4" gutterBottom>
            Ready to try it?
          </Typography>
          <Typography variant="body1" color="text.secondary" paragraph>
            Use code <strong>VANFREE</strong> for your first subscription to Vancouver Events free. See what you've been missing.
          </Typography>
          <Link href="/invites" passHref legacyBehavior>
            <Button
              variant="contained"
              size="large"
              color="primary"
              sx={{ mt: 2 }}
            >
              Browse Invites
            </Button>
          </Link>
        </Box>
      </Container>
    </Section>
  );
}

export default TestimonialsSection;
