import React, { useState } from "react";
import Grid from "@mui/material/Grid";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import { useForm } from "react-hook-form";
import { useAuth } from "util/auth";

import { 
//  Button, 
  Box, 
  Typography
} from "@mui/material";


function SettingsGeneral(props) {
  const auth = useAuth();
  const [pending, setPending] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();

  const onSubmit = (data) => {
    // Show pending indicator
    setPending(true);

    return auth
      .updateProfile(data)
      .then(() => {
        // Set success status
        props.onStatus({
          type: "success",
          message: "Your profile has been updated",
        });
      })
      .catch((error) => {
        if (error.code === "auth/requires-recent-login") {
          props.onStatus({
            type: "requires-recent-login",
            // Resubmit after reauth flow
            callback: () => onSubmit(data),
          });
        } else {
          // Set error status
          props.onStatus({
            type: "error",
            message: error.message,
          });
        }
      })
      .finally(() => {
        // Hide pending indicator
        setPending(false);
      });
  };

  return (
<>
      <Typography variant="h6" sx={{ mb: 2 }}>
        Account Information
      </Typography>
      <Typography variant="body1" sx={{ mb: 3 }}>
Your email is how we reach you with updates and reminders. Make any changes you need, then save to keep everything current.
      </Typography>

    <form onSubmit={handleSubmit(onSubmit)}>
      <Grid container={true} spacing={2}>
        <Grid item={true} xs={12}>
          <TextField
            type="text"
            label="Name"
            placeholder="Name"
            defaultValue={auth.user?.name}
            error={errors.name ? true : false}
            helperText={errors.name && errors.name.message}
            fullWidth={true}
            {...register("name", { required: "Please enter your name" })}
          />
        </Grid>
        <Grid item={true} xs={12}>
          <TextField
            type="email"
            label="Email"
            placeholder="user@example.com"
            defaultValue={auth.user?.email}
            error={errors.email ? true : false}
            helperText={errors.email && errors.email.message}
            fullWidth={true}
            {...register("email", { required: "Please enter your email" })}
          />
        </Grid>
        <Grid item={true} xs={12}>
          <Button
            variant="contained"
            color="primary"
            size="large"
            type="submit"
            disabled={pending}
            fullWidth={true}
          >
            {!pending && <span>Save</span>}

            {pending && <CircularProgress size={28} />}
          </Button>
        </Grid>
{/*
        <Grid item={true} xs={12}>

{auth?.user?.uid}

        </Grid>
*/}
      </Grid>
    </form>
</>
  );
}

export default SettingsGeneral;
