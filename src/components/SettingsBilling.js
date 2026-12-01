import React, { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { useAuth } from "util/auth";
import { redirectToBilling } from "util/stripe";
import { 
  Button, 
  Box, 
  Typography
} from "@mui/material";

function SettingsBilling(props) {
  const router = useRouter();
  const auth = useAuth();
  const [loading, setLoading] = useState(true);

  const handleButtonClick = () => {
    redirectToBilling().catch((error) => {
      props.onStatus({
        type: "error",
        message: error.message,
      });
    });
  };

useEffect(() => {
  setLoading(false); // Always set false immediately
}, []);


  return (
    <>
      <Typography variant="h6" sx={{ mb: 2 }}>
        Billing Management
      </Typography>

      <Typography variant="body1" sx={{ mb: 3 }}>
        We've teamed up with Stripe to give you complete control over your
        subscriptions, invoices, and more. Manage your billing effortlessly and
        enjoy a seamless experience tailored to your needs.
      </Typography>
      
      <Button 
            size="large"

        disabled={loading} 
        onClick={handleButtonClick}
        variant="contained"
      >
        MANAGE BILLING
      </Button>
    </>
  );
}

export default SettingsBilling;
