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
//import { useItem, updateItem, createItem } from 'util/db';
//import UploadJSON from './UploadJSON';
import { Typography } from '@mui/material';
//import { storage } from '../util/firebase';
//import { ref, getDownloadURL, uploadBytes } from 'firebase/storage';



import { useLens } from '../util/LensContext';




function EditLensModal(props) {
  const auth = useAuth();
  const [pending, setPending] = useState(false);
  const [formAlert, setFormAlert] = useState(null);

  const {lens, setLens, isModal, setIsModal} = useLens();


  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
  } = useForm();

useEffect(()=>{

// On load
setIsModal(true);

// Cleanup function to run when the component unmounts
    return () => {
      console.log('EditLensModal Component will unmount');
      // Place any cleanup code here
setIsModal(false);
    };

}, []);

useEffect(()=>{

console.log("EditLensModal isModal", isModal);

}, [isModal]);

 // const { data: itemData, status: itemStatus } = useItem(props.id);

  // Effect to load existing item data

/*
  useEffect(() => {
    if (itemStatus === 'success') {
      setValue('name', itemData.name);
      setReturnChartImageUrl(itemData.returnChartUrl);
      setHeroImageUrl(itemData.heroUrl); 
      setCovidPerformanceImageUrl(itemData.covidPerformanceUrl);
      setfinancialCrisisImageUrl(itemData.financialCrisisUrl);
    }
  }, [itemStatus, itemData, setValue]);
*/
/*
  const handleImageChange = (event, setFile, setImageUrl) => {
    const file = event.target.files[0];
    if (file) {
      setFile(file);
      setImageUrl(URL.createObjectURL(file));
    }
  };
*/
/*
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
*/

//  if (props.id && itemStatus !== 'success') {
//    return null;
//  }

useEffect(()=>{

console.log("EditLensModal lens", lens);

},[lens]);

function handleClear(t) {
setPending(false);
setLens((l) => ({ ...l, text: "" }));

props.onDone();

}

  const onSubmit = async (formData) => {
    setPending(true);

//setLens((l) => ({ ...l, text: formData?.lens }));
//setLens({text:formData?.lens});

console.log("EditLensModal onSubmit", formData);

setLens((l) => ({ ...l, text: formData?.lens }));
    try {
console.log("EditLensModal formData",formData);

setIsModal(false);
      props.onDone();
    } catch (error) {
console.log("EditLensModal error");
setIsModal(false);
      setPending(false);
      setFormAlert({
        type: 'error',
        message: error.message,
      });
    }
  };

//useEffect(()=>{

//if (isModal == null) {return;}

//console.log("EditLensModal isModal", isModal);

//},[isModal]);

  return (
    <Dialog open={true} onClose={props.onDone}>
      <DialogTitle>Set lens</DialogTitle>
      <DialogContent sx={{ overflow: 'visible' }}>
      {formAlert && (
          <Alert severity={formAlert.type} sx={{ mb: 4 }}>
            {formAlert.message}
          </Alert>
        )}

        <form onSubmit={handleSubmit(onSubmit)}>
        <Grid container={true} spacing={3}>
{/*
{JSON.stringify(lens, null, 2)}
*/}
            <Grid item={true} xs={12}>
              <TextField
                type="text"
                label="Lens"
                defaultValue={lens?.text ?? ""}
                error={errors.name ? true : false}
                helperText={errors.name && errors.name.message}
                fullWidth={true}
                autoFocus={true}
                {...register("lens", { required: "Please enter a lens" })}
              />

            </Grid>





          {/* Submit Button */}
          <Grid item={true} xs={12}>
            <Button variant="contained" color="primary" size="large" type="submit" disabled={pending}>
              {pending ? <CircularProgress size={28} /> : 'Save'}
            </Button>
        {/*  </Grid>*/}
{' '}

          {/* Submit Button */}
        {/*  <Grid item={true} xs={12}>*/}

      <Button variant="outlined" color="secondary" size="large" onClick={handleClear} disabled={pending}>
        Clear
      </Button>

          </Grid>


          </Grid>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default EditLensModal;
