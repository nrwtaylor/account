import React from 'react';
import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import { getFirestore, collection, query, where, getDocs } from "firebase/firestore"; // Adjusted imports to include query-related functions
import { firebaseApp } from "util/firebase"; // Make sure this path matches your project structure
import { Container } from "@mui/material";
import { Card, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, Grid, Typography, Box, Divider } from '@mui/material';

const db = getFirestore(firebaseApp);




const StrategyData = () => {
  const router = useRouter();
  const { slug } = router.query; // Extract the slug from the URL
  // Assuming the slug's format allows us to directly use it as the shortId
  const shortId = slug?.split('-').pop() || ''; 

  const [strategy, setStrategy] = useState(null);

  useEffect(() => {
    const fetchStrategyByShortId = async () => {
      if (shortId) {
        // Construct a query against the 'items' collection where 'shortId' field matches our extracted shortId
        const q = query(collection(db, "items"), where("shortId", "==", shortId));
        const querySnapshot = await getDocs(q);

        if (!querySnapshot.empty) {
          // Assuming shortId is unique, there should be only one matching document
          setStrategy(querySnapshot.docs[0].data());
        } else {
          console.log("No strategy found with shortId:", shortId);
          // Handle the case where no document matches the shortId
        }
      }
    };

    fetchStrategyByShortId();
  }, [shortId]);

  const item = strategy;

  if (!strategy) return <div>Loading...</div>;

  return (
<>
 
 
<TableContainer  variant="none">
      <Table aria-label="simple table">
        {/* <TableHead>
          <TableRow>
            <TableCell>Column 1</TableCell>
            <TableCell>Column 2</TableCell>
          </TableRow>
        </TableHead> */}
        <TableBody>
          <TableRow >
            <TableCell >Total Trades</TableCell>
            <TableCell sx={{textAlign:'right'}}>{item.Total_Trades}</TableCell>
          </TableRow>
          <TableRow sx={{backgroundColor:'#f7f7f7'}}>
            <TableCell>Alpha</TableCell>
            <TableCell sx={{textAlign:'right'}}>{item.Alpha}</TableCell>
          </TableRow>
          <TableRow>
            <TableCell>Beta</TableCell>
            <TableCell sx={{textAlign:'right'}}>{item.Beta}</TableCell>
          </TableRow>
          <TableRow sx={{backgroundColor:'#f7f7f7'}}>
            <TableCell>Sharpe Ratio</TableCell>
            <TableCell sx={{textAlign:'right'}}>{item.Sharpe_Ratio}</TableCell>
          </TableRow>
          <TableRow>
            <TableCell >Sortino Ratio</TableCell>
            <TableCell sx={{textAlign:'right'}}>{item.Sortino_Ratio}</TableCell>
          </TableRow>
          <TableRow sx={{backgroundColor:'#f7f7f7'}}>
            <TableCell>Treynor Ratio</TableCell>
            <TableCell sx={{textAlign:'right'}}> {item.Treynor_Ratio}</TableCell>
          </TableRow>
          {/* <TableRow>
            <TableCell>Row 7, Column 1</TableCell>
            <TableCell>Row 7, Column 2</TableCell>
          </TableRow>
          <TableRow>
            <TableCell>Row 8, Column 1</TableCell>
            <TableCell>Row 8, Column 2</TableCell>
          </TableRow> */}
        </TableBody>
      </Table>
    </TableContainer>


  </>
  );
};

export default StrategyData;
