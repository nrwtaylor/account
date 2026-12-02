import React,{useState} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/router';
import {useAuth} from 'util/auth';
import {accountApi} from 'util/accountApi';
import {Alert,Box,Button,Card,CardContent,Stack,TextField,Typography,Divider} from '@mui/material';
export default function AuthPage(){
 const router=useRouter(), type=router.query.type||'signin', {signin,signup,signinWithProvider,sendPasswordResetEmail,confirmPasswordReset}=useAuth();
 const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[name,setName]=useState(''),[error,setError]=useState(''),[success,setSuccess]=useState(''),[busy,setBusy]=useState(false),[providers,setProviders]=useState([]);
 React.useEffect(()=>{fetch(`${process.env.NEXT_PUBLIC_ACCOUNT_BASE_PATH||'/account'}/api/auth/provider`).then(r=>r.ok?r.json():{providers:[]}).then(d=>setProviders(d.providers||[])).catch(()=>setProviders([]));},[]);
 const title=type==='signup'?'Create your Account':type==='forgotpass'?'Reset your password':type==='changepass'?'Choose a new password':'Welcome back';
 const continueHandoff=async()=>{
   if(router.query.applicationId&&router.query.redirectUri){
    const h=await accountApi('/api/sso/authorize',{applicationId:router.query.applicationId,redirectUri:router.query.redirectUri},'POST');
    const target=new URL(router.query.redirectUri);target.searchParams.set('code',h.code);if(router.query.state)target.searchParams.set('state',router.query.state);window.location.assign(target.toString());
   } else { const next=typeof router.query.next==='string'?router.query.next:'/';let safe='/';try{const parsed=new URL(next,window.location.origin);if(parsed.origin===window.location.origin)safe=parsed.pathname+parsed.search+parsed.hash;}catch{};router.push(safe); }
  };
 const onProvider=async(provider)=>{setBusy(true);setError('');try{await signinWithProvider(provider);await continueHandoff();}catch(err){setError(err.message||'Unable to sign in.');}finally{setBusy(false);}};
 const submit=async e=>{e.preventDefault();setBusy(true);setError('');setSuccess('');try{
  if(type==='signup'){const created=await signup(email,password,name);if(router.query.applicationId&&!created.emailVerified){setSuccess('Your account is ready. Verify your email using the message we sent, then sign in to continue to the application.');}else if(router.query.applicationId){await continueHandoff();}else router.push('/');}
  else if(type==='forgotpass'){await sendPasswordResetEmail(email);setSuccess('If an account exists for that email, password reset instructions have been sent.');}
  else if(type==='changepass'){await confirmPasswordReset(password,router.query.oobCode);setSuccess('Your password has been changed. You can now sign in.');}
  else {await signin(email,password);await continueHandoff();}
 }catch(err){setError(err.message||'Unable to complete request.');}finally{setBusy(false);}};
 return <Box sx={{maxWidth:480,mx:'auto',py:5}}><Card variant="outlined"><CardContent sx={{p:{xs:3,sm:5}}}><Typography variant="h4" fontWeight={800} sx={{mb:1}}>{title}</Typography><Typography color="text.secondary" sx={{mb:3}}>One account for your connected applications.</Typography>
 <form onSubmit={submit}><Stack spacing={2}>{error&&<Alert severity="error">{error}</Alert>}{success&&<Alert severity="success">{success}</Alert>}
 {type==='signup'&&<TextField label="Name" value={name} onChange={e=>setName(e.target.value)} autoComplete="name"/>}
 {type!=='changepass'&&<TextField label="Email address" type="email" required value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email"/>}
 {type!=='forgotpass'&&<TextField label="Password" type="password" required value={password} onChange={e=>setPassword(e.target.value)} autoComplete={type==='signup'||type==='changepass'?'new-password':'current-password'} inputProps={{minLength:8}}/>}
 <Button type="submit" variant="contained" size="large" disabled={busy}>{busy?'Please wait…':type==='signup'?'Create account':type==='forgotpass'?'Send reset link':type==='changepass'?'Change password':'Sign in'}</Button>
 </Stack></form>
 {providers.length>0 && (type==='signin'||type==='signup') && <><Divider sx={{my:3}}>or continue with</Divider><Stack spacing={1}>{providers.map(provider=><Button key={provider} variant="outlined" size="large" disabled={busy} onClick={()=>onProvider(provider)}>{type==='signup'?'Sign up':'Continue'} with {provider==='google'?'Google':provider==='facebook'?'Facebook':provider==='twitter'?'X / Twitter':'GitHub'}</Button>)}</Stack></>}
 <Stack direction="row" justifyContent="space-between" sx={{mt:3}}><Button component={Link} href={type==='signup'?'/auth/signin':'/auth/signup'}>{type==='signup'?'Already have an account? Sign in':'Create account'}</Button>{type!=='changepass'&&<Button component={Link} href="/auth/forgotpass">Forgot password?</Button>}</Stack>
 </CardContent></Card></Box>;
}
