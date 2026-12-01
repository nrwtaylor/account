import React from "react";
import Container from "@mui/material/Container";
import Grid from "@mui/material/Grid";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Link from "next/link";
import Section from "components/Section";
import SectionHeader from "components/SectionHeader";
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { Typography, Card } from "@mui/material";
import HeroSection2 from "./HeroSection2";


function StrategiesHeroSection(props) {

  console.log("hero section", props.HeroHex)


  return (
<>
<Box
    sx={{backgroundColor:"#f8f8f8", marginTop:'-70px',}}
    >
 


        {/* <Box
          component="img"
          src={props.bgImage}
          alt="illustration"
          sx={{
            // margin: "0px auto",
           marginBottom: "30px",
            // maxWidth: "570px",
            // maxHeight:'550px',
            display: "block",
            // height: "auto",
            width: "100%",
          }}
        /> */}

<HeroSection2
        bgColor="default"
        size="large"
        bgImage="{props.bgImage}"
        bgImageOpacity={1}
        title="Classic Portfolio"
        subtitle="This landing page is perfect for showing off your awesome product and driving people to sign up for a paid plan."
        buttonText="Get Started"
        buttonColor="primary"
        buttonPath="/pricing"
      />


    </Box>
    </>
  );
}

export default StrategiesHeroSection;
