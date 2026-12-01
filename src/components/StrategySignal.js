import React, { useEffect, useMemo } from 'react';
import { useSignalItem } from "util/db";
import { Box, Grid, Typography } from '@mui/material';

const StrategySignal = ({ item }) => {
  const itemId = item.id;

  const { data: tradingSignals, isLoading: signalsLoading, error: signalsError } = useSignalItem(itemId);

  useEffect(() => {
    console.log("Fetched trading signals:", tradingSignals);
    console.log("signals error:", signalsError);
  }, [tradingSignals, signalsError]); // This effect runs when tradingSignals or signalsError changes

  // Memoize the sorted array to prevent unnecessary re-computations
  const sortedSignals = useMemo(() => {
    if (!tradingSignals) return [];

    // Clone to avoid mutating the original array
    const signalsCopy = [...tradingSignals];

    // Sort the signals by createdAt, most recent first
    signalsCopy.sort((a, b) => b.createdAt.seconds - a.createdAt.seconds);

    return signalsCopy;
  }, [tradingSignals]);

  if (signalsLoading) {
    return <div>Loading signals...</div>;
  }

  if (signalsError) {
    return <div>Error fetching signals: {signalsError.message}</div>;
  }

  return (
    <>
      {sortedSignals.length > 0 ? (
        sortedSignals.map((signal, index) => (
          <Box
            key={signal.id}
            sx={{
              backgroundColor: index === 0 ? '#c5f0c7' : index % 2 === 1 ? '#eae9e9' : '#f7f7f7', // First item green, then alternate colors
              padding: 1
            }}
          >
            <Grid container spacing={1}>
              <Grid item xs={12} sm={4}>
                <Typography variant="subtitle2">
                  {new Date(signal.createdAt.seconds * 1000).toLocaleString()}
                </Typography>
              </Grid>

              <Grid item xs={12} sm={8}>
                <Typography variant="subtitle1"> 
                  {signal.signal}
                </Typography>
              </Grid>
            </Grid>
          </Box>
        ))
      ) : (
        <Typography>No signals for this item.</Typography>
      )}
    </>
  );
};

export default StrategySignal;
