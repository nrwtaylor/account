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
import { useItemsByOwner, useItems } from "util/db"; // Ensure this is correctly imported
import {
  CardHeader,
  Box,
  IconButton,
  Divider,
  useMediaQuery,
  useTheme,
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
import ThingCard from "components/ThingCard";

import { useStripe } from "util/StripeContext";

//import { useStack } from "stack-js/src/StackContext";
//import { StripeProvider } from "stack/StripeContext";
//import {StripeProvider} from "stack-js/src/StackContext";

function SignalCards(props) {
  //  const { userSubscriptions, products, loading, error } = useStripe();

  const { products, loading, error: errorStripe } = useStripe();

  useEffect(() => {
    console.log("SignalCards products", products);
  }, [products]);

  const router = useRouter();
  const theme = useTheme();

  const matchesSM = useMediaQuery(theme.breakpoints.down("sm"));

  const { data: items, isLoading, error } = useItems();

  const [sortedItems, setSortedItems] = useState([]);

  const handleCardClick = (item) => {
    if (item?.name == null) {
      return;
    }

    const url = `/strategies/${
      item.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") +
      "-" +
      item.id.substring(0, 4).toLowerCase()
    }`;
    router.push(url);
  };

  // State to manage sort direction
  const [sortDirection, setSortDirection] = useState("asc"); // 'asc' or 'desc'

  /*
  console.log(graph);
  useEffect(() => {

console.log("StrategyCard items", items);

    if (items) {
      const itemsToSort = [...items];
      itemsToSort.sort((a, b) => {
        if (a.name < b.name) return sortDirection === "asc" ? -1 : 1;
        if (a.name > b.name) return sortDirection === "asc" ? 1 : -1;
        return 0;
      });
console.log("StrategyCard itemsToSort", itemsToSort);
      setSortedItems(itemsToSort);
    }
  }, [items, sortDirection]);
*/

  useEffect(() => {
    console.log("SignalCards products", products);

    if (products) {
      const itemsToSort = [...products];
      itemsToSort.sort((a, b) => {
        if (a.name < b.name) return sortDirection === "asc" ? -1 : 1;
        if (a.name > b.name) return sortDirection === "asc" ? 1 : -1;
        return 0;
      });
      console.log("SignalCards itemsToSort", itemsToSort);
      setSortedItems(itemsToSort);
    }
  }, [products, sortDirection]);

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
      {/* <QuantConnectAPIComponent /> */}

      <Container maxWidth="lg">
        <SectionHeader
          title={props.title}
          subtitle={props.subtitle}
          size={4}
          sx={{ textAlign: "center" }}
        />

        {/* <Button onClick={toggleSortDirection}>Toggle Sort</Button> */}
        <Grid container={true} justifyContent="center" spacing={4}>
          {sortedItems.map((item, index) => (
            <>
              <Grid item={true} xs={12} key={index}>
                {JSON.stringify(item, null, 2)}
                <ThingCard key={index} signal={item} />
              </Grid>
            </>
          ))}
        </Grid>
      </Container>
    </Section>
  );
}

export default SignalCards;
