import React from 'react';
import { Card, CardContent, CardHeader, Typography, CardActions, Button, Divider, Box, Grid } from '@mui/material';
import { useItem } from 'util/db';
import Link from 'next/link';

function ItemData({ itemId, userSubscription, signals = [] }) {
  const { data: itemData, status: itemStatus } = useItem(itemId);

  if (itemStatus === 'loading') return <div>Loading item...</div>;
  if (!itemData) return <div>Item not found</div>;

  // Assuming signal.createdAt is a Firestore Timestamp, convert and sort signals
  const sortedSignals = [...signals].sort((a, b) => b.createdAt.toDate() - a.createdAt.toDate());

  return (
    <Card elevation={0} sx={{ border: '1px solid #d0d0d0' }}>
      <CardHeader 
        title={
          <Link 
            href={`/strategies/${itemData?.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + itemData?.id.substring(0, 4).toLowerCase()}`} 
            passHref>
            {itemData.name}
          </Link>
        }
        subheader={`Subscription Status: ${userSubscription.subscriptionStatus}`}
      />
      <CardContent sx={{paddingTop:'0px'}}>
        <Typography variant="subtitle1" component="div" gutterBottom color="textSecondary">
          Signals
        </Typography>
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
                    {signal.createdAt.toDate().toLocaleString()}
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
      </CardContent>
    </Card>
  );
}

export default ItemData;
