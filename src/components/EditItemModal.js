import React, { useState, useEffect } from 'react';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import Alert from '@mui/material/Alert';
import Grid from '@mui/material/Grid';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import { useForm } from 'react-hook-form';
import { useAuth } from 'util/auth';
import { useItem, updateItem, createItem } from 'util/db';
import UploadJSON from './UploadJSON';
import { Typography } from '@mui/material';
import { storage } from '../util/firebase';
import { ref, getDownloadURL, uploadBytes } from 'firebase/storage';

function EditItemModal(props) {
  const auth = useAuth();
  const [pending, setPending] = useState(false);
  const [formAlert, setFormAlert] = useState(null);
  const [jsonData, setJsonData] = useState({});
  const [returnChartFile, setReturnChartFile] = useState(null);
  const [covidPerformanceFile, setCovidPerformanceFile] = useState(null);
  const [returnChartImageUrl, setReturnChartImageUrl] = useState(null);
  const [covidPerformanceImageUrl, setCovidPerformanceImageUrl] = useState(null);
  const [heroFile, setHeroFile] = useState(null);
  const [heroImageUrl, setHeroImageUrl] = useState(null);
  const [financialCrisisFile, setfinancialCrisisFile] = useState(null);
  const [financialCrisisImageUrl, setfinancialCrisisImageUrl] = useState(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
  } = useForm();

  const { data: itemData, status: itemStatus } = useItem(props.id);

  // Effect to load existing item data
  useEffect(() => {
    if (itemStatus === 'success') {
      setValue('name', itemData.name);
      setReturnChartImageUrl(itemData.returnChartUrl);
      setHeroImageUrl(itemData.heroUrl); 
      setCovidPerformanceImageUrl(itemData.covidPerformanceUrl);
      setfinancialCrisisImageUrl(itemData.financialCrisisUrl);
    }
  }, [itemStatus, itemData, setValue]);

  const handleImageChange = (event, setFile, setImageUrl) => {
    const file = event.target.files[0];
    if (file) {
      setFile(file);
      setImageUrl(URL.createObjectURL(file));
    }
  };

  const handleImageChangeExtended = (event, setFile, setImageUrl) => {
    const file = event.target.files[0];
    if (file) {
      setFile(file);
      setImageUrl(URL.createObjectURL(file));
    }
  };


  const handleProcessData = (processedJsonData) => {
    setJsonData(processedJsonData);
  };

  if (props.id && itemStatus !== 'success') {
    return null;
  }

  const uploadFileToStorage = async (file, pathPrefix) => {
    const storageRef = ref(storage, `${pathPrefix}/${new Date().getTime()}_${file.name}`);
    const snapshot = await uploadBytes(storageRef, file);
    return getDownloadURL(snapshot.ref);
  };

  const onSubmit = async (formData) => {
    setPending(true);

    try {
      let heroUrl = heroImageUrl;
      let returnChartUrl = returnChartImageUrl;
      let covidPerformanceUrl = covidPerformanceImageUrl;
      let financialCrisisUrl = financialCrisisImageUrl;
      if (heroFile) {
        heroUrl = await uploadFileToStorage(heroFile, 'hero');
      }
      
      if (heroFile) {
        heroUrl = await uploadFileToStorage(heroFile, 'hero');
      }
      if (returnChartFile) {
        returnChartUrl = await uploadFileToStorage(returnChartFile, 'returnCharts');
      }
      
      if (financialCrisisFile) {
        financialCrisisUrl = await uploadFileToStorage(financialCrisisFile, 'financialCrisis');
      }
      if (covidPerformanceFile) {
        covidPerformanceUrl = await uploadFileToStorage(covidPerformanceFile, 'covidPerformance');
      }

      const dataToSubmit = {
        ...formData,
        ...jsonData,
        owner: auth.user?.uid,
        returnChartUrl,
        covidPerformanceUrl,
        financialCrisisUrl,
        heroUrl, 
      };

      if (props.id) {
        await updateItem(props.id, dataToSubmit);
      } else {
        await createItem(dataToSubmit);
      }

      props.onDone();
    } catch (error) {
      setPending(false);
      setFormAlert({
        type: 'error',
        message: error.message,
      });
    }
  };

  return (
    <Dialog open={true} onClose={props.onDone}>
      <DialogTitle>{props.id ? 'Update' : 'Create'} Item</DialogTitle>
      <DialogContent sx={{ overflow: 'visible' }}>
      {formAlert && (
          <Alert severity={formAlert.type} sx={{ mb: 4 }}>
            {formAlert.message}
          </Alert>
        )}

        <form onSubmit={handleSubmit(onSubmit)}>
        <Grid container={true} spacing={3}>
            <Grid item={true} xs={12}>
              <TextField
                type="text"
                label="Name"
                defaultValue={itemData && itemData.name}
                error={errors.name ? true : false}
                helperText={errors.name && errors.name.message}
                fullWidth={true}
                autoFocus={true}
                {...register("name", { required: "Please enter a name" })}
              />

            </Grid>

            <Grid item={true} xs={12}>
              <TextField
                type="text"
                label="Description"
                defaultValue={itemData && itemData.description}
                error={errors.description ? true : false}
                helperText={errors.description && errors.description.message}
                fullWidth={true}
                autoFocus={true}
                {...register("description", { required: "Please enter a description" })}
              />

            </Grid>

{/* 
            <Grid item={true} xs={12}>
              <TextField
                type="text"
                label="Stripe priceId"
                defaultValue={itemData && itemData.priceId}
                error={errors.priceId ? true : false}
                helperText={errors.priceId && errors.priceId.message}
                fullWidth={true}
                autoFocus={true}
                {...register("priceId", { required: "Please enter a priceId" })}
              />

            </Grid> */}

            {/* <Grid item={true} xs={12}>
              <TextField
                type="text"
                label="Subscription Price"
                defaultValue={itemData && itemData.subscriptionPrice}
                error={errors.subscriptionPrice ? true : false}
                helperText={errors.subscriptionPrice && errors.subscriptionPrice.message}
                fullWidth={true}
                autoFocus={true}
                {...register("subscriptionPrice", { required: "Please enter a subscription price" })}
              />

            </Grid> */}

            <Grid item={true} xs={12}>
              <TextField
                type="text"
                label="Holdings"
                defaultValue={itemData && itemData.holdings}
                error={errors.holdings ? true : false}
                helperText={errors.holdings && errors.holdings.message}
                fullWidth={true}
                autoFocus={true}
                {...register("holdings", { required: "Please enter holdings" })}
              />

            </Grid>


<Grid item={true} xs={12}>
            <UploadJSON onProcessData={handleProcessData} />
            </Grid>


            <Grid item={true} xs={12}>
              <TextField
                type="text"
                label="HeroHex"
                defaultValue={itemData && itemData.heroHexBackground}
                error={errors.heroHexBackground ? true : false}
                helperText={errors.heroHexBackground && errors.heroHexBackground.message}
                fullWidth={true}
                autoFocus={true}
                {...register("heroHexBackground", { required: "Please enter a color hex" })}
              />

            </Grid>


            <Grid item={true} xs={12}>
            <Typography>Hero Image</Typography>
            <Button variant="contained" component="label">
              Upload File
              <input type="file" hidden onChange={(e) => handleImageChange(e, setHeroFile, setHeroImageUrl)} />
            </Button>
            {heroImageUrl && <img src={heroImageUrl} alt="Hero Image Preview" style={{ width: '100%', marginTop: 10 }} />}
    
          </Grid>




       
          <Grid item={true} xs={12}>
            <Typography>Return Chart</Typography>
            <Button variant="contained" component="label">
              Upload File
              <input type="file" hidden onChange={(e) => handleImageChange(e, setReturnChartFile, setReturnChartImageUrl)} />
            </Button>
            {returnChartImageUrl && <img src={returnChartImageUrl} alt="Return Chart Preview" style={{ width: '100%', marginTop: 10 }} />}
          </Grid>


          <Grid item={true} xs={12}>
            <Typography>Financial Crisis</Typography>
            <Button variant="contained" component="label">
              Upload File
              <input type="file" hidden onChange={(e) => handleImageChangeExtended(e, setfinancialCrisisFile, setfinancialCrisisImageUrl)} />
            </Button>
            {financialCrisisImageUrl && <img src={financialCrisisImageUrl} alt="Financial Crisis Preview" style={{ width: '100%', marginTop: 10 }} />}
          </Grid>



          {/* Image Upload for COVID Performance */}
          <Grid item={true} xs={12}>
            <Typography>COVID Performance</Typography>
            <Button variant="contained" component="label">
              Upload File
              <input type="file" hidden onChange={(e) => handleImageChange(e, setCovidPerformanceFile, setCovidPerformanceImageUrl)} />
            </Button>
            {covidPerformanceImageUrl && <img src={covidPerformanceImageUrl} alt="COVID Performance Preview" style={{ width: '100%', marginTop: 10 }} />}
          </Grid>
          {/* Submit Button */}
          <Grid item={true} xs={12}>
            <Button variant="contained" color="primary" size="large" type="submit" disabled={pending}>
              {pending ? <CircularProgress size={28} /> : 'Save'}
            </Button>
          </Grid>
          </Grid>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default EditItemModal;
