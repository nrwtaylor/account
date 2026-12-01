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
import { CardHeader, Box, IconButton, Divider, useMediaQuery, useTheme } from "@mui/material";
import Link from "next/link";
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import graph from "./../images/graph.png";
import QuantConnectAPIComponent from "./QuantConnectAPIComponent";
import SubscribeButton from "./SubscribeButton";
import PageLoader from "./PageLoader";
import { useAuth } from "util/auth";
import HeroSection2 from "./HeroSection2";
import { useRouter } from 'next/router';



import { useStripe } from "util/StripeContext";

import Image from "components/Image";

function StrategyCard(props) {


//  const { userSubscriptions, products, loading, error } = useStripe();
  const {products, loading, error:errorStripe } = useStripe();

useEffect(()=>{

console.log("StrategyCard products", products);

},[products]);

  const router = useRouter();
  const theme = useTheme();

  const matchesSM = useMediaQuery(theme.breakpoints.down('sm'));


const { data: items, isLoading, error } = useItems();



  const [sortedItems, setSortedItems] = useState([]);

const [url, setUrl] = useState();

function makeUrl(item) {

let itemId = null;
if (item.id) {
itemId = item.id;
}

if (item.itemId) {

itemId = item.itemId;

}

const m = makeIdentifier(item);

//    const u = `/strategies/${item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + itemId.substring(0, 4).toLowerCase()}`;
    const u = `/strategies/${m}`;


return u;

}

function makeIdentifier(item) {

let itemId = null;
if (item.id) {
itemId = item.id;
}

if (item.itemId) {

itemId = item.itemId;

}

  //  const u = `/strategies/${item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + itemId.substring(0, 4).toLowerCase()}`;
    const u = `${item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + itemId.substring(0, 4).toLowerCase()}`;

return u;

}


  const handleCardClick = (item) => {

    if (item?.name == null) {
       return;
    }
console.log("StrategyCard item", item);

const u = makeUrl(item);
/*
let itemId = null;
if (item.id) {
itemId = item.id;
}

if (item.itemId) {

itemId = item.itemId;

}

    const u = `/strategies/${item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + itemId.substring(0, 4).toLowerCase()}`;

setUrl(u);
*/
    router.push(u);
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

console.log("StrategyCard products", products);

    if (products) {
      const itemsToSort = [...products];
      itemsToSort.sort((a, b) => {
        if (a.name < b.name) return sortDirection === "asc" ? -1 : 1;
        if (a.name > b.name) return sortDirection === "asc" ? 1 : -1;
        return 0;
      });
console.log("StrategyCard itemsToSort", itemsToSort);
      setSortedItems(itemsToSort);
    }
  }, [products, sortDirection]);


  const toggleSortDirection = () => {
    setSortDirection((prevDirection) =>
      prevDirection === "asc" ? "desc" : "asc"
    );
  };

  if (isLoading) return <div><PageLoader/></div>;
  if (error) return <div>An error occurred: {error.message}</div>;

  return (
    <Section
      bgColor={props.bgColor}
      size={props.size}
      bgImage={props.bgImage}
      bgImageOpacity={props.bgImageOpacity}
    >

{/* <QuantConnectAPIComponent /> */}


      <Container maxWidth="lg" >
        <SectionHeader
          title={props.title}
          subtitle={props.subtitle}
          size={4}
          sx={{ textAlign: "center" }}
        />


        
        {/* <Button onClick={toggleSortDirection}>Toggle Sort</Button> */}
        <Grid container={true} justifyContent="center"  spacing={4}>
          {sortedItems.map((item, index) => (
            
          <Grid item={true} xs={12} key={index} >




              <Card elevation={0} onClick={() => handleCardClick(item)} sx={{cursor:'pointer'}}>

               
                  <CardContent>
                

                
                  <CardHeader
title=
  
  {item.name}

                 sx={{ paddingBottom: '25px' }}
                    action={item.name &&
                      !matchesSM && (
<Link href={makeUrl(item)} passHref >
                    {/*    <Link  href={`/strategies/${item?.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + item?.id?.substring(0, 4).toLowerCase()}`} passHref> */}
                          <Button variant="outlined">
                            Learn More <ArrowForwardIcon />
                          </Button>
                        </Link>
                      )
                    }
                  />
              

                    <Grid container alignItems="center" spacing={4}>
                      {/* Main Image on the Left */}
                      <Grid item xs={12} sm={7} >

Strategy Card

                        <CardMedia
                          component="img"
                          image={"https://stackr.ca/images/" + makeIdentifier(item) + ".png" ||item.image || graph.src} // Adjust according to how you import or manage images
                          alt={item.name}
                          title={item.title}
                          sx={{ width: "100%" }}
                        />

{/*<pre>{JSON.stringify(item, null,2)}</pre>*/}                       
                      </Grid>

                      {/* Four Boxes on the Right */}

           
                      <Grid item xs={12} sm={5} >
                     
                        <Grid
                          container
                          spacing={2}
                          
                          // sx={{ background: "#f7f7f7" }}
                        >
                                
                          {/* Top Left Box */}
                          <Grid
                            item
                            xs={12}
                            sx={{ borderBottom: "1px solid lightgrey", padding: 1 }}
                          >
                     
                            <Box
                              display="flex"
                              justifyContent="space-between"
                              alignItems="center"
                            >
                              <Typography
                                variant="body2"
                                color="textSecondary"
                                component="span"
                              >
                                Compounded Annual Return
                              </Typography>
                              <Typography
                                variant="body2"
                                color="textSecondary"
                                component="span"
                              >
                              <b>{item.Compounding_Annual_Return}%</b> 
                              </Typography>
                            </Box>
                          </Grid>

                          {/* Top Right Box */}
                          <Grid
                            item
                            xs={12}
                            sx={{ borderBottom: "1px solid lightgrey", padding: 1 }}
                          >
                            <Box
                              display="flex"
                              justifyContent="space-between"
                              alignItems="center"
                            >
                              <Typography
                                variant="body2"
                                color="textSecondary"
                                component="span"
                              >
                                Max Drawdown
                              </Typography>
                              <Typography
                                variant="body2"
                                color="textSecondary"
                                component="span"
                              >
                             <b> {item.Drawdown}%</b>  
                              </Typography>
                            </Box>
                          </Grid>

                          {/* Bottom Left Box */}
                          <Grid
                            item
                            xs={12}
                            sx={{ borderBottom: "1px solid lightgrey", padding: 1 }}
                          >
                            <Box
                              display="flex"
                              justifyContent="space-between"
                              alignItems="center"
                            >
                              <Typography
                                variant="body2"
                                color="textSecondary"
                                component="span"
                              >
                                Return
                              </Typography>
                              <Typography
                                variant="body2"
                                color="textSecondary"
                                component="span"
                              >
                             <b> {item.Net_Profit}%</b>  
                              </Typography>
                            </Box>
                          </Grid>

                          <Grid
                            item
                            xs={12}
                            sx={{ borderBottom: "1px solid lightgrey", padding: 1 }}
                          >
                            <Box
                              display="flex"
                              justifyContent="space-between"
                              alignItems="center"
                            >
                              <Typography
                                variant="body2"
                                color="textSecondary"
                                component="span"
                              >
                                Total Trades
                              </Typography>
                              <Typography
                                variant="body2"
                                color="textSecondary"
                                component="span"
                              >
                             <b> {item.Total_Trades}</b>  
                              </Typography>
                            </Box>
                          </Grid>

                          {/* Bottom Right Box */}
                          <Grid
                            item
                            xs={12}
                            sx={{ borderBottom: "1px solid lightgrey", padding: 1 }}
                          >
                            <Box
                              display="flex"
                              justifyContent="space-between"
                              alignItems="center"
                            >
                              <Typography
                                variant="body2"
                                color="textSecondary"
                                component="span"
                              >
                                Subscriber Capacity
                              </Typography>
                              <Typography
                                variant="body2"
                                color="textSecondary"
                                component="span"
                              >
                             <b> Content here</b>  
                              </Typography>
                            </Box>
                          </Grid>



                          <Grid
                            item
                            xs={12}
                      
                          >
                    

                              <SubscribeButton fullWidth={true} variant="contained" item={item} />
                            
                           
                          </Grid>


                        </Grid>
                      </Grid>
                    </Grid>
                  </CardContent>
           
              </Card>
             
        
            </Grid>
        
          ))}
    
        </Grid>
      </Container>
      
    </Section>
  );
}

export default StrategyCard;
