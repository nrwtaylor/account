import React from "react";
import Container from "@mui/material/Container";
import Grid from "@mui/material/Grid";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import NotificationsActiveIcon from "@mui/icons-material/NotificationsActive";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import SecurityIcon from "@mui/icons-material/Security";

function ValuePropositionSection() {
  const features = [
    {
      icon: <NotificationsActiveIcon sx={{ fontSize: 40, color: "primary.main" }} />,
      title: "Never Miss Out",
      description: "Get instant notifications when opportunities arise. We monitor so you don't have to.",
    },
    {
      icon: <TrendingUpIcon sx={{ fontSize: 40, color: "primary.main" }} />,
      title: "Stay Ahead",
      description: "Access exclusive data feeds and alerts from sources you might not even know about.",
    },
    {
      icon: <SecurityIcon sx={{ fontSize: 40, color: "primary.main" }} />,
      title: "Curated & Reliable",
      description: "Each subscription is carefully monitored and maintained for accuracy and timeliness.",
    },
  ];

  return (
    <Box sx={{ bgcolor: "background.paper", py: 8 }}>
      <Container maxWidth="lg">
        <Box sx={{ textAlign: "center", mb: 6 }}>
          <Typography variant="h4" gutterBottom>
            How It Works
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ maxWidth: 600, mx: "auto" }}>
            Subscribe to custom monitoring services. We watch the web for you and send alerts when something happens.
          </Typography>
        </Box>

        <Grid container spacing={4} justifyContent="center" >
          {features.map((feature, index) => (
            <Grid item xs={12} md={4} key={index}>
              <Box sx={{ textAlign: "center", px: 2 }}>
                <Box sx={{ mb: 2 }}>{feature.icon}</Box>
                <Typography variant="h6" gutterBottom>
                  {feature.title}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {feature.description}
                </Typography>
              </Box>
            </Grid>
          ))}
        </Grid>
      </Container>
    </Box>
  );
}

export default ValuePropositionSection;
