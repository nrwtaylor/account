import React from "react";
import Container from "@mui/material/Container";
import Grid from "@mui/material/Grid";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Link from "next/link";
import Section from "components/Section";
import SectionHeader from "components/SectionHeader";

function HeroSection2(props) {
  const hasImage = props.image;
  const hasButton = props.buttonText && props.buttonPath;

  return (
    <Section
      bgColor={props.bgColor}
      size={props.size}
      bgImage={props.bgImage}
      bgImageOpacity={props.bgImageOpacity}
    >
      <Container maxWidth="lg">
        <Grid container alignItems="center" spacing={hasImage ? 6 : 0} justifyContent="center">
          <Grid
            item
            xs={12}
            md={hasImage ? 6 : 12}
          >
            <Box
              sx={{
                textAlign: "center",
                maxWidth: hasImage ? "none" : 800,
                mx: hasImage ? 0 : "auto",
              }}
            >
              <SectionHeader
                title={props.title}
                subtitle={props.subtitle}
                size={2}
              />
              {hasButton && (
                <Link
                  href={props.buttonPath}
                  passHref={true}
                  legacyBehavior={true}
                >
                  <Button
                    variant="contained"
                    size="large"
                    color={props.buttonColor}
                  >
                    {props.buttonText}
                  </Button>
                </Link>
              )}
            </Box>
          </Grid>
          {hasImage && (
            <Grid item xs={12} md={6}>
              <figure style={{ margin: 0 }}>
                <Box
                  component="img"
                  src={props.image}
                  alt="illustration"
                  sx={{
                    margin: "0 auto",
                    maxWidth: "400px",
                    display: "block",
                    height: "auto",
                    width: "100%",
                  }}
                />
              </figure>
            </Grid>
          )}
        </Grid>
      </Container>
    </Section>
  );
}

export default HeroSection2;
