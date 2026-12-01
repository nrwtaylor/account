import React, { useState } from "react";
import Grid from "@mui/material/Grid";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Typography from "@mui/material/Typography";
import Box from "@mui/material/Box";
import { useForm } from "react-hook-form";
import { useAuth } from "util/auth";

import AuthSocial from "components/AuthSocial";

function SettingsPassword(props) {
  const auth = useAuth();
  const [pending, setPending] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    getValues,
    formState: { errors },
  } = useForm();

  // Check if user is using password authentication
  const isPasswordAuth = auth.user?.providers?.[0] === 'password';

  const onSubmit = (data) => {
    setPending(true);
    auth
      .updatePassword(data.pass)
      .then(() => {
        reset();
        props.onStatus({
          type: "success",
          message: "Your password has been updated",
        });
      })
      .catch((error) => {
        if (error.code === "auth/requires-recent-login") {
          props.onStatus({
            type: "requires-recent-login",
            callback: () => onSubmit({ pass: data.pass }),
          });
        } else {
          props.onStatus({
            type: "error",
            message: error.message,
          });
        }
      })
      .finally(() => {
        setPending(false);
      });
  };

  return (
    <>
      <Typography variant="h6" sx={{ mb: 2 }}>
        Password Management
      </Typography>

      {!isPasswordAuth ? (
        // Show for Google/social auth users
        <Box>
                <Typography variant="body1" sx={{ mb: 3 }}>
            Your account uses {auth.user?.providers?.[0] === 'google' ? 'Google' : 'social'} sign-in. 
            Passwords are managed through your {auth.user?.providers?.[0] === 'google' ? 'Google' : 'authentication provider'} account, not here.
          </Typography>
{/*
          <Button
            variant="outlined"
            onClick={() => {
              props.onStatus({
                type: "requires-recent-login",
                callback: () => {}
              });
            }}
          >
            Sign in with {auth.user?.providers?.[0] === 'google.com' ? 'Google' : 'Provider'} Again
          </Button>
*/}
{/*
    <AuthSocial
      type="signin"
      buttonText={`Sign in with ${auth.user?.providers?.[0] === 'google.com' ? 'Google' : 'Provider'} Again`}
      providers={[auth.user?.providers?.[0]]}
      showLastUsed={false}
      onAuth={() => {
        props.onStatus({
          type: "success",
          message: "Successfully re-authenticated"
        });
      }}
      onError={(message) => {
        props.onStatus({
          type: "error",
          message: message
        });
      }}
    />
*/}
        </Box>
      ) : (
        // Show password form for email/password users
        <>
          <Typography variant="body1" sx={{ mb: 3 }}>
            Keep your account secure by updating your password regularly.
          </Typography>
          <form onSubmit={handleSubmit(onSubmit)}>
            <Grid container={true} spacing={2}>
              <Grid item={true} xs={12}>
                <TextField
                  type="password"
                  label="New Password"
                  placeholder="Password"
                  error={errors.pass ? true : false}
                  helperText={errors.pass && errors.pass.message}
                  fullWidth={true}
                  {...register("pass", { required: "Please enter a password" })}
                />
              </Grid>
              <Grid item={true} xs={12}>
                <TextField
                  type="password"
                  label="Confirm New Password"
                  placeholder="Confirm Password"
                  error={errors.confirmPass ? true : false}
                  helperText={errors.confirmPass && errors.confirmPass.message}
                  fullWidth={true}
                  {...register("confirmPass", {
                    required: "Please enter your new password again",
                    validate: (value) => {
                      if (value === getValues().pass) {
                        return true;
                      } else {
                        return "This doesn't match your password";
                      }
                    },
                  })}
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
            </Grid>
          </form>
        </>
      )}
    </>
  );
}

export default SettingsPassword;
