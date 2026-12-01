import React, { useEffect } from "react";
import Container from "@mui/material/Container";
import Box from "@mui/material/Box";
import Alert from "@mui/material/Alert";
import Grid from "@mui/material/Grid";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Typography from "@mui/material/Typography";
import MuiLink from "@mui/material/Link";
import Link from "next/link";
import { useRouter } from "next/router";
import Section from "components/Section";
import SectionHeader from "components/SectionHeader";
import DashboardItems from "components/DashboardItems";
import { useAuth } from "util/auth";
import { isAdminUser } from "util/auth";

function DashboardSection2(props) {
  const auth = useAuth();
  const router = useRouter();

  const { user, authChecked } = useAuth();



  return (
    <Section
      bgColor={props.bgColor}
      size={props.size}
      bgImage={props.bgImage}
      bgImageOpacity={props.bgImageOpacity}
    >
      <Container>
        <SectionHeader
          title={props.title}
          subtitle={props.subtitle}
          size={4}
          sx={{ textAlign: "center" }}
        />

        {router.query.paid && auth.user?.planIsActive && (
          <Alert
            severity="success"
            sx={{ mx: "auto", mb: 4, maxWidth: "400px" }}
          >
            You are now subscribed to the {auth.user?.planId} plan
            <Box
              component="span"
              role="img"
              aria-label="party"
              sx={{ ml: "10px" }}
            >
              🥳
            </Box>
          </Alert>
        )}

        <Grid container={true} spacing={4}>
          <Grid item={true} xs={12} md={12}>
            <DashboardItems />
          </Grid>
          <Grid item={true} xs={12} md={12}>
            <Card>
              <CardContent sx={{ padding: 3 }}>
                <Box>
                 
                  <Box sx={{ mt: 3 }}>
                    <Typography variant="h6" paragraph={true}>
                      <strong>Extra debug info</strong>
                    </Typography>
                    <Typography component="div">
                      <div>
                        You are signed in as <strong>{auth.user?.email}</strong>.
                      </div>
{/* 
                      {auth.user?.stripeSubscriptionId && (
                        <>
                          <div>
                            You are subscribed to the{" "}
                            <strong>{auth.user?.planId} plan</strong>.
                          </div>
                          <div>
                            Your plan status is{" "}
                            <strong>
                              {auth.user?.stripeSubscriptionStatus}
                            </strong>
                            .
                          </div>
                        </>
                      )} */}

                      {/* <div>
                        You can change your account info{` `}
                        {auth.user?.stripeSubscriptionId && <>and plan{` `}</>}
                        in{` `}
                        <Link
                          href="/settings/general"
                          passHref={true}
                          legacyBehavior={true}
                        >
                          <MuiLink>
                            <strong>settings</strong>
                          </MuiLink>
                        </Link>
                        .
                      </div> */}

                      {/* {!auth.user?.stripeSubscriptionId && (
                        <div>
                          You can signup for a plan in{" "}
                          <Link
                            href="/pricing"
                            passHref={true}
                            legacyBehavior={true}
                          >
                            <MuiLink>
                              <strong>pricing</strong>
                            </MuiLink>
                          </Link>
                          .
                        </div>
                      )} */}
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Container>
    </Section>
  );
}

export default DashboardSection2;
