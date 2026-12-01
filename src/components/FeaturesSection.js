import React from "react";
import Container from "@mui/material/Container";
import Grid from "@mui/material/Grid";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import TuneIcon from "@mui/icons-material/Tune";
import MonitorHeartIcon from "@mui/icons-material/MonitorHeart";
import FavoriteIcon from "@mui/icons-material/Favorite";
import Section from "components/Section";

function FeaturesSection(props) {
  const items = [
    {
      title: "We Watch, You Choose",
      description:
        "We monitor sources across Canada and beyond - event venues, industry publications, data feeds, community calendars. You subscribe to the topics you care about, then choose which alerts you actually want to receive. Get notified about new events in Vancouver, BC mining updates, Salish Sea boat shows, or sensor data from connected devices. You're in control of what reaches you and when.",
      icon: TuneIcon,
      iconColor: "primary.main",
    },
    {
      title: "Real Infrastructure, Real Value",
      description:
        "We've built monitoring infrastructure that checks sources, processes signals, and tracks changes over time. Before you subscribe, see exactly what you're getting - how many sources we're watching, when the last signal came through, how active the monitoring is. Some services have run reliably for years. Others are growing coverage. You're subscribing to real infrastructure, not promises.",
      icon: MonitorHeartIcon,
      iconColor: "secondary.main",
    },
    {
      title: "Every Subscription Matters",
      description:
        "This is a small Canadian operation. We're not venture-backed or algorithm-driven. Every subscription directly funds the servers, expands our source coverage, and keeps the monitoring active. When you subscribe, you're not just getting alerts - you're supporting independent infrastructure that serves Canadians first. Use code VANFREE for your Vancouver Events subscription free, then help us keep building what matters to you.",
      icon: FavoriteIcon,
      iconColor: "#00d1b2",
    },
  ];

  return (
    <Section
      bgColor={props.bgColor}
      size={props.size}
      bgImage={props.bgImage}
      bgImageOpacity={props.bgImageOpacity}
    >
      <Container>
        <Grid container={true} alignItems="center" spacing={8}>
          <Grid container={true} item={true} direction="column" xs={12} md={6}>
            <Box
              component="figure"
              sx={{
                margin: "0 auto",
                maxWidth: "570px",
                width: "100%",
                "& > img": {
                  width: "100%",
                },
              }}
            >
              <img src={props.image} alt="" />
            </Box>
          </Grid>
          <Grid item={true} xs={12} md={6}>
            {items.map((item, index) => (
              <Grid
                item={true}
                container={true}
                direction="row"
                justifyContent="center"
                alignItems="center"
                spacing={5}
                key={index}
                sx={{
                  // Spacing between rows
                  "&:not(:last-child)": {
                    mb: 3,
                  },
                }}
              >
                <Grid item={true} xs="auto">
                  <Box
                    sx={{
                      color: item.iconColor,
                      display: "flex",
                      justifyContent: "center",
                      fontSize: "70px",
                      width: "70px",
                      height: "70px",
                    }}
                  >
                    <item.icon fontSize="inherit" />
                  </Box>
                </Grid>
                <Grid item={true} xs={true}>
                  <Typography variant="h5" gutterBottom={true}>
                    {item.title}
                  </Typography>
                  <Typography variant="subtitle1">
                    {item.description}
                  </Typography>
                </Grid>
              </Grid>
            ))}
          </Grid>
        </Grid>
      </Container>
    </Section>
  );
}

export default FeaturesSection;
