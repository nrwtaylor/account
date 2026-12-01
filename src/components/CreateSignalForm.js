import React, { useState, useEffect } from "react";
import { Box, Button, TextField, CircularProgress, Alert, Typography } from "@mui/material";
import { useCreateSignalForItem } from "util/db";
import { useActiveSubscriptionCustomerEmails } from "util/db";

const CreateSignalComponent = ({ item }) => {
  const [userInput, setUserInput] = useState("");
  const { mutate: createSignal, isLoading, error } = useCreateSignalForItem();
  const [fetchEmails, setFetchEmails] = useState(false);
  const [emailSent, setEmailSent] = useState(false); // New state to track email sending status
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

console.log ("createsignalform item", item)
console.log("email sent xxx", emailSent)
  const handleChange = (event) => {
    setUserInput(event.target.value);
  };

  const triggerEmailSend = async (emails, emailBody) => { // Now accepts emailBody as an argument
    if (emails.length > 0) {
      setIsSendingEmail(true); 
      try {
        console.log({
          customerEmails: emails,
          subject: `${item.name} Signal Alert`,
          body: emailBody, // This should log the actual content being sent
        });
  
        const response = await fetch("/api/sendSignal", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            customerEmails: emails,
            subject: `🔔 Signal Alert: ${item.name}`,
            signal: emailBody, // Use emailBody in the email's body
            templateId: 1,
          }),
        });
  
        if (!response.ok) {
          throw new Error("Failed to send emails");
        }
  
        const responseData = await response.json();
        console.log("Emails sent successfully:", responseData);
        setEmailSent(true); // Update the state to reflect the email sending status
        setIsSendingEmail(false); 
      } catch (error) {
        console.error("Error sending emails:", error);
        setIsSendingEmail(false); 
      } finally {
        setUserInput(""); // Reset input field
      }
    }
  };
  
  const { customerEmails, isLoading: emailsLoading, isError: emailsError } = useActiveSubscriptionCustomerEmails(item.id, {
    enabled: fetchEmails,
  });

  // Effect to trigger email sending after emails are fetched
  useEffect(() => {
    if (fetchEmails && customerEmails.length > 0 && !emailSent) {
      triggerEmailSend(customerEmails, userInput); // Pass userInput to triggerEmailSend
    }
  }, [customerEmails, fetchEmails, emailSent, userInput]); // Include userInput in the dependency array

  console.log("user input create signal", userInput)

  const handleSubmit = (event) => {
    event.preventDefault();
    setIsSubmitting(true); // Immediately indicate submission
    // setEmailSent(false); // Reset emailSent state to allow new emails to be sent
    
    createSignal({ itemId: item.id, signal: userInput }, {
      onSuccess: () => {
        setFetchEmails(true); // Trigger fetching of customer emails
        setIsSubmitting(false); // Reset isSubmitting after triggering email fetch
      },
      onError: () => {
        setIsSubmitting(false); // Also reset isSubmitting on error
      }
    });
  };


  return (
    <form onSubmit={handleSubmit}>
      <TextField
        fullWidth
        label="Signal Content"
        variant="outlined"
        value={userInput}
        onChange={handleChange}
        disabled={isLoading || emailSent || fetchEmails}
        margin="normal"
      />
<Button
  type="submit"
  variant="contained"
  color="primary"
  disabled={isSubmitting || emailSent || fetchEmails}
>
  {isSubmitting ? <CircularProgress size={24} /> : "Submit"}
</Button>
<Box py={1}>
{emailSent && (<Typography>Email Sent</Typography>)}
</Box>
      {error && <Alert severity="error">{error.message}</Alert>}
    </form>
  );
};

export default CreateSignalComponent;

