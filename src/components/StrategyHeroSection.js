import React from "react";
import Container from "@mui/material/Container";
import Grid from "@mui/material/Grid";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Link from "next/link";
import Section from "components/Section";
import SectionHeader from "components/SectionHeader";
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { Typography, Card } from "@mui/material";
import Image from "components/Image";

function StrategyHeroSection(props) {
  console.log("hero section", props.HeroHex)
  return (
    <Box
      sx={{backgroundColor:props.HeroHex, marginTop:'-80px', paddingTop:'80px'}}
    >
      <Container>
        <Box pt={0} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          {/* Left: See All Invites */}
          <Link
            href="/invites"
            passHref={true}
            legacyBehavior={true}
          >
            <Button startIcon={<ArrowBackIcon />} sx={{textTransform:'none'}}>
              <Typography variant="h6">
                <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
                  See All{' '}
                </Box>
                Invites
              </Typography>
            </Button>
          </Link>

          {/* Right: See All Subscriptions */}
          <Link
            href="/active"
            passHref={true}
            legacyBehavior={true}
          >
            <Button endIcon={<ArrowForwardIcon />} sx={{textTransform:'none'}}>
              <Typography variant="h6">
                <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
                  See All{' '}
                </Box>
                Subscriptions
              </Typography>
            </Button>
          </Link>
        </Box>

        <Grid container={true} alignItems="center" spacing={6}>
          <Grid item={true} xs={12} md={true}>
            {/* <Typography variant="h1">{props.title}</Typography> */}
            {/*
            <figure>
              <Box
                component="img"
                src={props.image}
                alt="illustration"
                sx={{
                  margin: "-30px auto",
                  marginBottom: "-30px",
                  maxWidth: "570px",
                  maxHeight:'250px',
                  display: "block",
                  height: "auto",
                  width: "auto",
                }}
              />
            </figure>
            */}	
            {/* <Container maxWidth="md">
              <Button variant="contained">Hello</Button>
            </Container> */}
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
}

export default StrategyHeroSection;
