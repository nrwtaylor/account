import React, { useState, useEffect } from "react";
import Container from "@mui/material/Container";
import Grid from "@mui/material/Grid";
import Card from "@mui/material/Card";
import CardActionArea from "@mui/material/CardActionArea";
import CardMedia from "@mui/material/CardMedia";
import CardContent from "@mui/material/CardContent";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import Section from "components/Section";
import SectionHeader from "components/SectionHeader";
import { useItemsByOwner, useItems } from "util/db";
import {
  CardHeader,
  Box,
  IconButton,
  Divider,
  useMediaQuery,
  useTheme,
  Chip,
} from "@mui/material";
import Link from "next/link";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import graph from "./../images/graph.png";
import QuantConnectAPIComponent from "./QuantConnectAPIComponent";
import SubscribeButton from "./SubscribeButton";
import PageLoader from "./PageLoader";
import { useAuth } from "util/auth";
import HeroSection2 from "./HeroSection2";
import { useRouter } from "next/router";
import { useStripe } from "util/StripeContext";
import Image from "components/Image";

function NonAuthThingCard(props) {
  const {
    products,
    userInvites,
    userSubscriptions,
    loading,
    error: errorStripe,
  } = useStripe();

  const router = useRouter();
  const theme = useTheme();
  const matchesSM = useMediaQuery(theme.breakpoints.down("sm"));
  const { data: items, isLoading, error } = useItems();
  const [sortedItems, setSortedItems] = useState([]);
  const [url, setUrl] = useState();

  // Dev mode detection
  const isDev = process.env.NODE_ENV === "development";

  // Mock data for dev (will be replaced by API)
  const getDevMockData = (item) => ({
    signalCount: Math.floor(Math.random() * 10) + 1,
    lastEventDate: "2 days ago",
    currentSubscribers: Math.floor(Math.random() * parseInt(item?.data?.subscriberCapacity || "0")),
  });

  function makeUrl(item) {
    let itemId = null;
    if (item.id) {
      itemId = item.id;
    }
    if (item.itemId) {
      itemId = item.itemId;
    }
    const m = makeIdentifier(item);
    const u = `/${m}`;
    return u;
  }

  function generateInvites(products, userSubscriptions) {
    const userSubscriptionIds = new Set(
      userSubscriptions.map((subscription) => subscription.itemId)
    );
    const invites = products.filter(
      (product) => !userSubscriptionIds.has(product.itemId)
    );
    return invites;
  }

  function makeIdentifier(item) {
    let itemId = null;
    if (item.id) {
      itemId = item.id;
    }
    if (item.itemId) {
      itemId = item.itemId;
    }
    if (item?.name == null) {
      return null;
    }
    const u = `${
      item.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") +
      "-" +
      itemId.substring(0, 4).toLowerCase()
    }`;
    return u;
  }

  const handleCardClick = (item) => {
    if (item?.name == null) {
      return;
    }
    const u = makeUrl(item);
    router.push(u);
  };

  const [sortDirection, setSortDirection] = useState("asc");

  useEffect(() => {
    if (products) {
      const userInvites = generateInvites(products, userSubscriptions);
      var itemsToSort = [...products];

      if (Array.isArray(userInvites) && userInvites.length > 0) {
        itemsToSort = [...userInvites];
      }

      itemsToSort.sort((a, b) => {
        if (a.name < b.name) return sortDirection === "asc" ? -1 : 1;
        if (a.name > b.name) return sortDirection === "asc" ? 1 : -1;
        return 0;
      });

      setSortedItems(itemsToSort);
    }
  }, [items, userInvites, userSubscriptions, products, sortDirection]);

  const toggleSortDirection = () => {
    setSortDirection((prevDirection) =>
      prevDirection === "asc" ? "desc" : "asc"
    );
  };

  if (isLoading)
    return (
      <div>
        <PageLoader />
      </div>
    );
  if (error) return <div>An error occurred: {error.message}</div>;

  return (
    <Section
      bgColor={props.bgColor}
      size={props.size}
      bgImage={props.bgImage}
      bgImageOpacity={props.bgImageOpacity}
    >
      <Container maxWidth="lg">
        <SectionHeader
          title={props.title}
          subtitle={props.subtitle}
          size={4}
          sx={{ textAlign: "center" }}
        />

        <Grid container justifyContent="center" spacing={4}>
          {sortedItems && sortedItems.length === 0 && (
            <Grid item xs={12}>
              <Typography textAlign="center" color="textSecondary">
                No invitations found. Check back later, we are adding more
                subscriptions.
              </Typography>
            </Grid>
          )}
          
          {sortedItems.map((item, index) => {
            const mockData = isDev ? getDevMockData(item) : null;
            const spotsAvailable = isDev 
              ? parseInt(item?.data?.subscriberCapacity || "0") - mockData.currentSubscribers
              : null;

            return (
              <Grid item={true} xs={12} md={6} lg={4} key={index}>
                <Card
                  elevation={2}
                  onClick={() => handleCardClick(item)}
                  sx={{
                    cursor: "pointer",
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    transition: "transform 0.2s, box-shadow 0.2s",
                    "&:hover": {
                      transform: "translateY(-4px)",
                      boxShadow: 4,
                    },
                    maxWidth: "100%",
                    overflow: "hidden",
                  }}
                >
                  <CardMedia
                    component="img"
                    image={
                      "https://stackr.ca/images/" +
                        makeIdentifier(item) +
                        ".png" ||
                      item.image ||
                      graph.src
                    }
                    alt={item?.name}
                    sx={{
                      height: 200,
                      width: "100%",
                      objectFit: "cover",
                    }}
                  />
                  
                  <CardContent sx={{ flexGrow: 1, display: "flex", flexDirection: "column" }}>
                    <Typography variant="h6" gutterBottom>
                      {item?.data?.name}
                    </Typography>
                    
                    <Typography 
                      variant="body2" 
                      color="textSecondary" 
                      sx={{ mb: 2, flexGrow: 1 }}
                    >
                      {item?.data?.description}
                    </Typography>

                    {isDev && (
                      <Box sx={{ mb: 2 }}>
                        <Typography variant="caption" color="textSecondary" display="block">
                          Monitoring {mockData.signalCount} sources • Last alert {mockData.lastEventDate}
                        </Typography>
                        <Typography variant="caption" color="primary" display="block" sx={{ mt: 0.5 }}>
                          {spotsAvailable} {spotsAvailable === 1 ? 'spot' : 'spots'} available
                        </Typography>
                      </Box>
                    )}

                    <SubscribeButton
                      fullWidth={true}
                      variant="contained"
                      item={item}
                    />
                  </CardContent>
                </Card>
              </Grid>
            );
          })}
        </Grid>
      </Container>
    </Section>
  );
}

export default NonAuthThingCard;
