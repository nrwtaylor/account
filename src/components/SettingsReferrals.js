import React, { useState, useEffect } from "react";
import { useStripeData } from "util/functions";
import { apiRequest } from "util/util";
import { 
  Box, 
  Typography, 
  TextField,
  IconButton,
  Alert,
  Paper,
  Grid,
  CircularProgress,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Divider
} from "@mui/material";
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import EditIcon from '@mui/icons-material/Edit';

function SettingsReferrals(props) {
  const { referralData, loadingReferrals, referralHistory, loadingReferralHistory, fetchReferralHistory, changeReferralCode,  refetchReferralStats  } = useStripeData();
  const [copySuccess, setCopySuccess] = useState(false);
  const [changeCodeDialog, setChangeCodeDialog] = useState(false);
  const [newCodeInput, setNewCodeInput] = useState('');
  const [changeCodeError, setChangeCodeError] = useState('');
  const [changingCode, setChangingCode] = useState(false);

  // Fetch history on mount
  useEffect(() => {
    if (referralData) {
      fetchReferralHistory();
    }
  }, [referralData]);

  const handleCopyCode = () => {
    if (referralData?.referral_code) {
      navigator.clipboard.writeText(referralData.referral_code);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    }
  };

  const handleOpenChangeCode = () => {
    setNewCodeInput('');
    setChangeCodeError('');
    setChangeCodeDialog(true);
  };


const handleChangeCode = async () => {
  setChangeCodeError('');
  
  if (!/^[A-Z0-9]{6,20}$/.test(newCodeInput)) {
    setChangeCodeError('Code must be 6-20 uppercase letters/numbers, no spaces');
    return;
  }

  setChangingCode(true);
  
  try {
    await changeReferralCode(newCodeInput);
    
    setChangeCodeDialog(false);
    setChangingCode(false);

await refetchReferralStats();    

    props.onStatus({
      type: "success",
      message: `Referral code changed to ${newCodeInput}`
    });
    
   // window.location.reload();
    
  } catch (error) {
    setChangeCodeError(error.message || 'Failed to change code');
    setChangingCode(false);
  }
};

  const derphandleChangeCode = async () => {
    setChangeCodeError('');
    
    if (!/^[A-Z0-9]{6,20}$/.test(newCodeInput)) {
      setChangeCodeError('Code must be 6-20 uppercase letters/numbers, no spaces');
      return;
    }

    setChangingCode(true);
    
    try {
      const response = await apiRequest(
        "api/greywolf/changeReferralCode",
        "POST",
        { newCode: newCodeInput }
      );

      if (!response.ok) {
        setChangeCodeError(response.error || 'Failed to change code');
        setChangingCode(false);
        return;
      }

      setChangeCodeDialog(false);
      setChangingCode(false);
      
      props.onStatus({
        type: "success",
        message: `Referral code changed to ${newCodeInput}`
      });
      
      window.location.reload();
      
    } catch (error) {
      setChangeCodeError(error.message || 'Failed to change code');
      setChangingCode(false);
    }
  };

  if (loadingReferrals) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!referralData) {
    return (<>REFERRAL DATA NOT LOADED</>);
  }

  return (
    <>
{/*      <Paper elevation={2} sx={{ p: 3 }}> */}
<div>











     <Typography variant="h6" sx={{ mb: 2 }}>

{/*  <Typography variant="h5" sx={{ mb: 1, fontWeight: 600 }}> */}
    Referral Management
  </Typography>

                <Typography variant="body1" sx={{ mb: 3 }}>
Invite friends to join and get credits toward your subscription. The more people you refer, the more you earn.
Share your code to give friends and colleagues 50% off their first month. Or use it yourself. And share it.
          </Typography>

  
  <Box sx={{ 
    mb: 3, 
    p: 2, 
//    bgcolor: 'primary.light', 
bgcolor: 'white',
    borderRadius: 2,
    border: 1,
    borderColor: 'primary.main'
  }}>
    <Typography variant="body1" sx={{ mb: 1.5, fontWeight: 500 }}>
      How it works:
    </Typography>
    <Box component="ol" sx={{ m: 0, pl: 2.5 }}>
      <Typography component="li" variant="body2" sx={{ mb: 1 }}>
        <strong>Your friend subscribes</strong> with your code → they get <strong>50% off</strong> their first month
      </Typography>
      <Typography component="li" variant="body2" sx={{ mb: 1 }}>
        <strong>Friend pays for month 2</strong> (their first renewal) → you earn <strong>{(parseFloat(referralData.current_credit_rate || 0.20) * 100).toFixed(0)}% credit</strong>
      </Typography>
      <Typography component="li" variant="body2">
        <strong>Credits automatically apply</strong> to your next invoice
      </Typography>
    </Box>
    
    <Box sx={{ mt: 2, p: 1.5, bgcolor: 'white', borderRadius: 1 }}>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
        Example:
      </Typography>
      <Typography variant="body2">
        Friend subscribes at $20/month → Pays $10 first month (50% off) → Pays $20 second month → 
        <strong> You earn ${(20 * parseFloat(referralData.current_credit_rate || 0.20)).toFixed(2)} credit</strong>
      </Typography>
    </Box>
  </Box>

  <Box sx={{ mb: 3 }}>
    <Typography variant="subtitle1" sx={{ mb: 1, fontWeight: 600 }}>
      Your Referral Code
    </Typography>
    <Box sx={{ display: 'flex', gap: 1 }}>
      <TextField
        fullWidth
        value={referralData.referral_code}
        InputProps={{
          readOnly: true,
          sx: { 
            fontFamily: 'monospace', 
            fontSize: '1.1rem',
            fontWeight: 600,
            letterSpacing: 1
          }
        }}
        size="small"
      />
      <IconButton 
        onClick={handleCopyCode}
        color="primary"
        sx={{ border: 1, borderColor: 'divider' }}
        title="Copy code"
      >
        <ContentCopyIcon />
      </IconButton>
      <IconButton 
        onClick={handleOpenChangeCode}
        color="primary"
        sx={{ border: 1, borderColor: 'divider' }}
        title="Change code"
      >
        <EditIcon />
      </IconButton>
    </Box>
    {copySuccess && (
      <Alert severity="success" sx={{ mt: 1 }}>
        Code copied to clipboard!
      </Alert>
    )}
  </Box>

  <Grid container spacing={2}>
    <Grid item xs={6}>
      <Box sx={{ 
        textAlign: 'center', 
        p: 2.5, 
        bgcolor: 'white', 
        borderRadius: 2,
        border: 1,
        borderColor: 'success.main'
      }}>
        <Typography variant="h3" sx={{ fontWeight: 700, color: 'black' }}>
          {referralData?.converted_referrals || 0}
        </Typography>
        <Typography variant="body2" sx={{ fontWeight: 500, mt: 0.5 }}>
          Friends Converted
        </Typography>
        <Typography variant="caption" color="text.secondary">
          (paid 2+ months)
        </Typography>
      </Box>
    </Grid>
    <Grid item xs={6}>
      <Box sx={{ 
        textAlign: 'center', 
        p: 2.5, 
        bgcolor: 'white', 
        borderRadius: 2,
        border: 1,
        borderColor: 'secondary.main'
      }}>
        <Typography variant="h3" sx={{ fontWeight: 700, color: 'black' }}>
          ${referralData?.available_balance?.toFixed(2) || '0.00'}
        </Typography>
        <Typography variant="body2" sx={{ fontWeight: 500, mt: 0.5 }}>
          Available Credits
        </Typography>
        <Typography variant="caption" color="text.secondary">
          (applies to next bill)
        </Typography>
      </Box>
    </Grid>
  </Grid>

  {/* Rest of component stays the same */}















{/*


        <Typography variant="h6" sx={{ mb: 2 }}>
          Refer Friends & Earn Credits
        </Typography>
        
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Share your referral code and earn credits when friends subscribe. 
          They get 50% off their first payment, and you earn {(parseFloat(referralData.current_credit_rate || 0.20) * 100).toFixed(0)}% credit after their first renewal.
        </Typography>

        <Box sx={{ mb: 3 }}>
          <Typography variant="subtitle2" sx={{ mb: 1 }}>
            Your Referral Code
          </Typography>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <TextField
              fullWidth
              value={referralData.referral_code}
              InputProps={{
                readOnly: true,
              }}
              size="small"
            />
            <IconButton 
              onClick={handleCopyCode}
              color="primary"
              sx={{ border: 1, borderColor: 'divider' }}
              title="Copy code"
            >
              <ContentCopyIcon />
            </IconButton>
            <IconButton 
              onClick={handleOpenChangeCode}
              color="primary"
              sx={{ border: 1, borderColor: 'divider' }}
              title="Change code"
            >
              <EditIcon />
            </IconButton>
          </Box>
          {copySuccess && (
            <Alert severity="success" sx={{ mt: 1 }}>
              Code copied to clipboard!
            </Alert>
          )}
        </Box>

        <Grid container spacing={2}>
          <Grid item xs={6}>
            <Box sx={{ textAlign: 'center', p: 2, bgcolor: 'background.default', borderRadius: 1 }}>
              <Typography variant="h4" color="primary">
                {referralData.converted_referrals}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Successful Referrals
              </Typography>
            </Box>
          </Grid>
          <Grid item xs={6}>
            <Box sx={{ textAlign: 'center', p: 2, bgcolor: 'background.default', borderRadius: 1 }}>
              <Typography variant="h4" color="primary">
                ${referralData.available_balance.toFixed(2)}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Available Credits
              </Typography>
            </Box>
          </Grid>
        </Grid>

        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 2, textAlign: 'center' }}>
          Credits automatically apply to your next invoice
        </Typography>
*/}
        {/* Referral History Section */}
 {/*       <Divider sx={{ my: 3 }} /> */}
        

    <Typography variant="subtitle1" sx={{ mb: 1, mt: 3, fontWeight: 600 }}>

          Referral History
        </Typography>

        {loadingReferralHistory ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress />
          </Box>
        ) : referralHistory ? (
          <>
            {/* Summary Stats */}
            <Grid container spacing={2} sx={{ mb: 3 }}>
              <Grid item xs={3}>
                <Box sx={{ textAlign: 'center' }}>
                  <Typography variant="h6">{referralHistory.summary.total_referrals}</Typography>
                  <Typography variant="caption" color="text.secondary">Total</Typography>
                </Box>
              </Grid>
              <Grid item xs={3}>
                <Box sx={{ textAlign: 'center' }}>
                  <Typography variant="h6">{referralHistory.summary.active_referrals}</Typography>
                  <Typography variant="caption" color="text.secondary">Active</Typography>
                </Box>
              </Grid>
              <Grid item xs={3}>
                <Box sx={{ textAlign: 'center' }}>
                  <Typography variant="h6">{referralHistory.summary.credited_referrals}</Typography>
                  <Typography variant="caption" color="text.secondary">Credited</Typography>
                </Box>
              </Grid>
              <Grid item xs={3}>
                <Box sx={{ textAlign: 'center' }}>
                  <Typography variant="h6">${referralHistory.summary.total_credits_earned}</Typography>
                  <Typography variant="caption" color="text.secondary">Earned</Typography>
                </Box>
              </Grid>
            </Grid>

            {/* Codes Used */}
            {referralHistory.summary.codes.length > 0 && (
              <Box sx={{ mb: 2 }}>
                <Typography variant="caption" color="text.secondary">Codes Used:</Typography>
                <Box sx={{ mt: 1 }}>
                  {referralHistory.summary.codes.map(code => (
                    <Chip key={code} label={code} size="small" sx={{ mr: 1, mb: 1 }} />
                  ))}
                </Box>
              </Box>
            )}

            {/* Referral Table */}
            {referralHistory.referrals.length > 0 ? (
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Date</TableCell>
                      <TableCell>Code</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell>Credited</TableCell>
                      <TableCell align="right">Amount</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {referralHistory.referrals.map((ref, idx) => (
                      <TableRow key={idx}>
                        <TableCell>
                          {new Date(ref.created * 1000).toLocaleDateString()}
                        </TableCell>
                        <TableCell>{ref.code_used}</TableCell>
                        <TableCell>
                          <Chip 
                            label={ref.status} 
                            size="small" 
                            color={ref.status === 'active' ? 'success' : 'default'}
                          />
                        </TableCell>
                        <TableCell>
                          {ref.credited ? '✓' : '—'}
                        </TableCell>
                        <TableCell align="right">
                          ${ref.credit_amount}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            ) : (
              <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 2 }}>
                No referrals yet. Share your code to get started!
              </Typography>
            )}
          </>
        ) : (
          <Typography variant="body2" color="text.secondary">
            Unable to load history
          </Typography>
        )}
</div>
{/*      </Paper> */}

      {/* Change Code Dialog */}
      <Dialog open={changeCodeDialog} onClose={() => !changingCode && setChangeCodeDialog(false)}>
        <DialogTitle>Change Referral Code</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Choose a new referral code. Must be 6-20 characters, uppercase letters and numbers only.
          </Typography>
          <TextField
            autoFocus
            fullWidth
            label="New Code"
            value={newCodeInput}
            onChange={(e) => setNewCodeInput(e.target.value.toUpperCase())}
            placeholder="MYNEWCODE123"
            disabled={changingCode}
            error={!!changeCodeError}
            helperText={changeCodeError}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setChangeCodeDialog(false)} disabled={changingCode}>
            Cancel
          </Button>
          <Button onClick={handleChangeCode} disabled={changingCode} variant="contained">
            {changingCode ? 'Changing...' : 'Change Code'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

export default SettingsReferrals;
