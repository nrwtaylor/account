import React, { useState } from "react";
import Alert from "@mui/material/Alert";
import Grid from "@mui/material/Grid";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import { useForm } from "react-hook-form";
import contact from "util/contact";

import { Box, Typography } from '@mui/material';

function Contact(props) {
  const [pending, setPending] = useState(false);
  const [formAlert, setFormAlert] = useState(null);
  const {
    handleSubmit,
    register,
    reset,
    formState: { errors },
  } = useForm();

  const onSubmit = (data) => {
    // Show pending indicator
    setPending(true);

    contact
      .submit(data)
      .then(() => {
        // Clear form
        reset();
        // Show success alert message
        setFormAlert({
          type: "success",
          message: "Your message has been sent!",
        });
      })
      .catch((error) => {
        // Show error alert message
        setFormAlert({
          type: "error",
          message: error.message,
        });
      })
      .finally(() => {
        // Hide pending indicator
        setPending(false);
      });
  };

  return (
    <Box sx={{ padding: 2, backgroundColor: '#f5f5f5', borderRadius: 1 }}>
      <Typography variant="body1" component="div">
        nick@stackr.ca
      </Typography>
      <Typography variant="h6" component="div" sx={{ marginTop: 1 }}>
        Stackr Interactive Ltd
      </Typography>
      <Typography variant="body2" component="div" sx={{ marginTop: 1 }}>
        Boundary View Plaza
      </Typography>
      <Typography variant="body2" component="div" sx={{marginTop:1}} >
        Suite 201 - 3701 Hastings St
      </Typography>
      <Typography variant="body2" component="div" sx={{ marginTop: 1 }}>
        Burnaby, BC V5C 2H6
      </Typography>
    </Box>
  );

return (<>nick@stackr.ca
<br/>
Stackr Interactive Ltd<br/>
<br/>
Boundary View Plaza<br />
Suite 201 - 3701 Hastings St<br />
Burnaby, BC V5C 2H6<br />
</>);

  return (
    <>
      {formAlert && (
        <Alert severity={formAlert.type} sx={{ mb: 3 }}>
          {formAlert.message}
        </Alert>
      )}

      <form onSubmit={handleSubmit(onSubmit)}>
        <Grid container={true} spacing={2}>
          {props.showNameField && (
            <Grid item={true} xs={12} md={6}>
              <TextField
                type="text"
                label="Name"
                error={errors.name ? true : false}
                helperText={errors.name && errors.name.message}
                fullWidth={true}
                {...register("name", { required: "Please enter your name" })}
              />
            </Grid>
          )}

          <Grid item={true} xs={12} md={props.showNameField ? 6 : 12}>
            <TextField
              type="email"
              label="Email"
              error={errors.email ? true : false}
              helperText={errors.email && errors.email.message}
              fullWidth={true}
              {...register("email", { required: "Please enter your email" })}
            />
          </Grid>
          <Grid item={true} xs={12}>
            <TextField
              type="text"
              label="Message"
              multiline={true}
              rows={5}
              error={errors.message ? true : false}
              helperText={errors.message && errors.message.message}
              fullWidth={true}
              {...register("message", { required: "Please enter a message" })}
            />
          </Grid>
          <Grid item={true} xs={12}>
            <Button
              variant="contained"
              color="primary"
              size="large"
              type="submit"
              disabled={pending}
            >
              {!pending && <span>{props.buttonText}</span>}

              {pending && <CircularProgress size={28} />}
            </Button>
          </Grid>
        </Grid>
      </form>
    </>
  );
}

export default Contact;
