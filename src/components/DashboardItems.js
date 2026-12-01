import React, { useState } from "react";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Divider,
  Grid,
  Paper,
  Typography,
  Card,
  CardContent,
  CardActions,
  IconButton,
  CardHeader
} from "@mui/material";
import StarIcon from "@mui/icons-material/Star";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import EditItemModal from "components/EditItemModal";
import CreateSignalComponent from "./CreateSignalForm";
import StrategySignal from "./StrategySignal";
import { useAuth } from "util/auth";
import { updateItem, deleteItem, useItemsByOwner } from "util/db";

function DashboardItems(props) {
  const auth = useAuth();

  const { data: items, status: itemsStatus, error: itemsError } = useItemsByOwner(auth.user?.uid);
  const [creatingItem, setCreatingItem] = useState(false);
  const [updatingItemId, setUpdatingItemId] = useState(null);

  const itemsAreEmpty = !items || items.length === 0;

  const canUseStar = auth.user?.planIsActive && (auth.user?.planId === "pro" || auth.user?.planId === "business");

  const handleStarItem = (item) => {
    if (canUseStar) {
      updateItem(item.id, { featured: !item.featured });
    } else {
      alert("You must upgrade to the pro or business plan to use this feature");
    }
  };

  return (
    <>
      {itemsError && <Alert severity="error" sx={{ mb: 3 }}>{itemsError.message}</Alert>}

      <Box sx={{ p: 2 }}>
        <Typography variant="h5" gutterBottom>
          Strategies
        </Typography>
        <Button variant="contained" color="primary" onClick={() => setCreatingItem(true)}>
          Add Strategy
        </Button>
        <Divider sx={{ my: 2 }} />

        {itemsStatus === "loading" ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
            <CircularProgress />
          </Box>
        ) : itemsAreEmpty ? (
          <Typography textAlign="center" sx={{ p: 3 }}>
            Nothing yet. Click the button to add your first item.
          </Typography>
        ) : (
          <Grid container spacing={2}>
            {items.map((item, index) => (
              <Grid item xs={12} key={item.id}>
                <Card>
              <Box p={1} textAlign='right'>

                    <IconButton aria-label="star" onClick={() => handleStarItem(item)} sx={{ ...(item.featured && { color: "warning.main" }) }}>
                      <StarIcon />
                    </IconButton>
                    <IconButton aria-label="update" onClick={() => setUpdatingItemId(item.id)}>
                      <EditIcon />
                    </IconButton>
                    <IconButton aria-label="delete" onClick={() => deleteItem(item.id)}>
                      <DeleteIcon />
                    </IconButton>

                    </Box>
                  <CardContent>
                    <Typography variant="h6">{item.name}</Typography>
                    <CreateSignalComponent item={item} />
<Box py={2}>
  <Typography variant="h6" color="textSecondary" gutterBottom>Signals</Typography>
                    <StrategySignal item={item} />
                    </Box>
                  </CardContent>
                 
                </Card>
              </Grid>
            ))}
          </Grid>
        )}
      </Box>

      {creatingItem && <EditItemModal onDone={() => setCreatingItem(false)} />}
      {updatingItemId && <EditItemModal id={updatingItemId} onDone={() => setUpdatingItemId(null)} />}
    </>
  );
}

export default DashboardItems;
