import React from 'react';
import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import {
  getFirestore,
  collection,
  query,
  where,
  getDocs,
} from "firebase/firestore"; // Adjusted imports to include query-related functions
import { firebaseApp } from "util/firebase"; // Make sure this path matches your project structure
import { Container } from "@mui/material";
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Grid,
  Typography,
  Box,
} from "@mui/material";

const db = getFirestore(firebaseApp);

const StrategyDataSummary = ({ item }) => {
  return (
    <div style={{ overflowX: 'auto' }}> 
      <Grid
        container
        flexDirection="row"
        p={2}
        textAlign="center"
        sx={{ backgroundColor: "#e7e7e7", minWidth: 675 }}
      >
        <Grid item xs={2} sx={{borderRight:'2px solid white'}}>
          <Typography variant="h6">
{item.Compounding_Annual_Return ? `${item.Compounding_Annual_Return.toFixed(2)}%` : 'N/A'}
          </Typography>
          <Typography variant="body2" >
            Annual Return <br /> (Compounded)
          </Typography>
        </Grid>

        <Grid item xs={2} sx={{borderRight:'2px solid white'}}>
          <Typography variant="h6" color="error">{item.Drawdown}%</Typography>
          <Typography variant="body2">Max Drawdown</Typography>
        </Grid>

        <Grid item xs={2} sx={{borderRight:'2px solid white'}}>
          <Typography variant="h6">{item.Win_Rate}%</Typography>
          <Typography variant="body2">Win Rate</Typography>
        </Grid>

        <Grid item xs={2} sx={{borderRight:'2px solid white'}}>
          <Typography variant="h6">{item.Loss_Rate}%</Typography>
          <Typography variant="body2">Loss Rate</Typography>
        </Grid>

        <Grid item xs={2} sx={{borderRight:'2px solid white'}}>
          <Typography variant="h6">
    

{item.Another_Value ? `${item.Another_Value.toFixed(2)}%` : 'N/A'}            
            </Typography>
          <Typography variant="body2">Net Profit</Typography>
        </Grid>

        <Grid item xs={2}>
          <Typography variant="h6">{item.Profit_Loss_Ratio}:1</Typography>
          <Typography variant="body2">Profit Loss Ratio</Typography>
        </Grid>
      </Grid>
    </div>
  );
};

export default StrategyDataSummary;
