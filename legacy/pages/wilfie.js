import React from "react";
import Meta from "components/Meta";
import Section from "components/Section";
import { Container, Typography, CardMedia, Box } from "@mui/material";
import kitty from "./../images/kitty.jpg";
// import graph from "./../images/graph.png";



function WilfiePage(props) {
    console.log(kitty)

    const text = "kitty, smokey, mau mau, mommy, daddy, wilfie.";
    const words = text.split(", ");

  return (
    <>
      <Meta title="kitty, smokey, mau mau, mommy, daddy, wilfie." />
      <Section bgColor="wilfie">
        <Container>

<Box py={4}>
        <Typography variant="h1">
      {words.map((word, index) => (
        <span key={index} style={{ color: index % 2 === 0 ? 'red' : 'green' }}>
          {word}{index < words.length - 1 ? ', ' : '.'}
        </span>
      ))}
    </Typography>
    </Box>

<Typography variant="h3" sx={{color:'green'}}>

kitty is amazing

</Typography>

<Typography variant="h3" sx={{color:'orange'}}>

All my cats are cute and cuddly. They love to pounce on my mommy and daddy. They cuddle and wrestle with me. I love they so much. they make me laugh so much.

</Typography>

<CardMedia
                          component="img"
                          image="/_next/static/media/kitty.f95344e3.jpg"// Adjust according to how you import or manage images
                     
                          sx={{ width: "27%" }}
                        />

<Box py={4}>                    
<CardMedia
  component="iframe"
  src="https://www.youtube.com/embed/p4Je_XlMLjI?si=z7y5Udf7Xf_34gGh"
  sx={{ width: "100%", height: 500 }} // Adjust width and height as needed
/>
</ Box>

</Container>
</Section>
    </>
  );
}

export default WilfiePage;
