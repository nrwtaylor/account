import React from "react";
import Meta from "components/Meta";
import Container from "@mui/material/Container";
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Link from 'next/link';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import PublicIcon from '@mui/icons-material/Public';

function About(props) {
  return (
    <>
      <Meta title="About" />
      <Container maxWidth="md">
        <Box sx={{ py: 8 }}>
          <Typography variant="h3" gutterBottom>
            About Stackr
          </Typography>
          
          {/* Origin Story */}
          <Typography variant="h5" gutterBottom sx={{ mt: 4, mb: 2 }}>
            How This Started
          </Typography>
          
          <Typography variant="body1" paragraph sx={{ fontSize: '1.1rem', lineHeight: 1.8 }}>
            This project began with a simple goal: building a better thermostat. But working on that made something clear - to build useful autonomous devices, you need to know what's going on. You need monitoring, signals, and alerts about real conditions.
          </Typography>

          <Typography variant="body1" paragraph sx={{ fontSize: '1.1rem', lineHeight: 1.8 }}>
            We're living in an amazing moment. We have globally connected communications infrastructure and the technical ability to build almost anything we can imagine. The only thing missing is the tools to make it accessible. Stackr is our attempt to build those tools - starting with monitoring infrastructure that anyone can use.
          </Typography>

          {/* What We Do Now */}
          <Typography variant="h5" gutterBottom sx={{ mt: 4, mb: 2 }}>
            What Stackr Is Today
          </Typography>

          <Typography variant="body1" paragraph sx={{ fontSize: '1.1rem', lineHeight: 1.8 }}>
            We run monitoring services for events, industry updates, and connected devices. Subscribe to the topics you care about - Vancouver events, BC industry news, Salish Sea activities, or real-time IoT sensor data. Each subscription is active infrastructure with real monitoring, real signals, and real alerts.
          </Typography>

          <Typography variant="body1" paragraph sx={{ fontSize: '1.1rem', lineHeight: 1.8 }}>
            This is a small Canadian operation based in British Columbia. Every subscription funds the servers, expands source coverage, and keeps the monitoring active. We're building open-source tools and infrastructure, prioritizing what matters locally while staying connected globally.
          </Typography>

          {/* Why Canada/BC Section */}
          <Typography variant="h5" gutterBottom sx={{ mt: 4, mb: 2 }}>
            <PublicIcon sx={{ verticalAlign: 'middle', mr: 1 }} />
            Built in BC, Connected Globally
          </Typography>

          <Typography variant="body1" paragraph sx={{ fontSize: '1.1rem', lineHeight: 1.8 }}>
            We're based in British Columbia, and most of our monitoring covers Canadian topics - local events, BC industry, West Coast happenings. But good infrastructure should work anywhere. The tools we're building are open source and the approach scales beyond borders. We just happen to start with what we know best.
          </Typography>

          {/* Roadmap Section */}
          <Typography variant="h5" gutterBottom sx={{ mt: 4, mb: 2 }}>
            <TrendingUpIcon sx={{ verticalAlign: 'middle', mr: 1 }} />
            What's Next
          </Typography>

          <Typography variant="body1" paragraph sx={{ fontSize: '1.1rem', lineHeight: 1.8 }}>
            Right now we monitor sources and send alerts when events happen. The next step is forecasting - using historical patterns to predict what's likely to happen next. When will the next boat show be announced? What's the typical schedule for mining industry conferences? How do seasonal patterns affect event frequency?
          </Typography>

          <Typography variant="body1" paragraph sx={{ fontSize: '1.1rem', lineHeight: 1.8 }}>
            We're also expanding monitoring coverage, adding more Canadian regions and topics, and building better tools for people who want to monitor their own devices and data sources.
          </Typography>

          {/* How You Can Help Section */}
          <Typography variant="h5" gutterBottom sx={{ mt: 4, mb: 2 }}>
            How You Can Help
          </Typography>

          <Typography variant="body1" paragraph sx={{ fontSize: '1.1rem', lineHeight: 1.8 }}>
            The most direct way to support this work is subscribing. Every subscription funds the servers and lets us expand monitoring coverage. Beyond that, we're always looking for good sources to monitor - if you know event calendars, industry publications, or community boards that should be tracked, let us know.
          </Typography>

          <Typography variant="body1" paragraph sx={{ fontSize: '1.1rem', lineHeight: 1.8 }}>
            Event organizers and community groups: if you'd like your events automatically included in our monitoring, we can work with you. Industry organizations: if your sector needs better monitoring infrastructure, we're open to partnerships. People building IoT devices: if you want to add monitoring to your own equipment, reach out and we'll help you get started.
          </Typography>

          <Typography variant="body1" paragraph sx={{ fontSize: '1.1rem', lineHeight: 1.8 }}>
            Questions, suggestions, or partnership ideas? Visit our{' '}
            <Link href="/contact" passHref legacyBehavior>
              <a style={{ color: '#1976d2', textDecoration: 'none' }}>contact page</a>
            </Link>.
          </Typography>

          {/* CTA */}
          <Box sx={{ mt: 6, textAlign: 'center', py: 4, bgcolor: 'background.default', borderRadius: 2 }}>
            <Typography variant="h5" gutterBottom>
              Ready to Try It?
            </Typography>
            <Typography variant="body1" paragraph>
              Use code <strong>1STFREE</strong> for your first subscription free.
            </Typography>
            <Link href="/invites" passHref legacyBehavior>
              <Button variant="contained" size="large" color="primary">
                Browse Subscriptions
              </Button>
            </Link>
          </Box>

        </Box>
      </Container>
    </>
  );
}

export default About;
