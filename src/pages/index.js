import React,{useEffect,useState} from 'react';
import Link from 'next/link';
import {useAuth} from 'util/auth';
import {Alert,Box,Button,Card,CardContent,Grid,Stack,Typography,Chip} from '@mui/material';
export default function Overview(){
 const {user,authChecked}=useAuth(); const [data,setData]=useState(null),[apps,setApps]=useState([]);
 useEffect(()=>{if(!user)return;// Session handle is attached by the Account API client from JavaScript memory.
  import('util/accountApi').then(m=>Promise.all([m.accountApi('/api/account/overview'),m.accountApi('/api/applications')]).then(([o,a])=>{setData(o);setApps(a.applications||[])}).catch(()=>{}));
 },[user]);
 if(!authChecked)return <Box sx={{py:8,textAlign:'center'}}><Typography color='text.secondary'>Loading your account…</Typography></Box>;
 if(!user)return <Box sx={{maxWidth:720,mx:'auto',py:8,textAlign:'center'}}><Typography variant="h2" sx={{fontWeight:800,mb:2}}>Your account, connected.</Typography><Typography color="text.secondary" sx={{mb:4}}>Manage your identity, subscriptions, billing and access to every connected application.</Typography><Button component={Link} href="/auth/signin" variant="contained" size="large">Sign in to Account</Button><Button component={Link} href="/auth/signup" sx={{ml:1}} size="large">Create account</Button></Box>;
 return <Stack spacing={3}>
  <Box><Typography variant="h4" fontWeight={800}>Overview</Typography><Typography color="text.secondary">Manage your account and application access.</Typography></Box>
  {!user.emailVerified&&<Alert severity="warning">Verify your email address to complete your account setup. Check your inbox for a verification link.</Alert>}
  <Grid container spacing={2}>
   <Grid item xs={12} md={6}><Card variant="outlined"><CardContent><Typography color="text.secondary">Account profile</Typography><Typography variant="h5" fontWeight={700} sx={{my:1}}>{user.name||user.email}</Typography><Typography>{user.email}</Typography><Chip sx={{mt:2}} label={user.emailVerified?'Email verified':'Email verification pending'} color={user.emailVerified?'success':'warning'}/><Box sx={{mt:2}}><Button component={Link} href="/settings/profile">Manage profile</Button></Box></CardContent></Card></Grid>
   <Grid item xs={12} md={6}><Card variant="outlined"><CardContent><Typography color="text.secondary">Subscriptions</Typography><Typography variant="h5" fontWeight={700} sx={{my:1}}>{data?.subscriptions?.length??'—'} subscription records</Typography><Typography color="text.secondary">Your current plans and billing status.</Typography><Button component={Link} href="/settings/subscriptions" sx={{mt:2}}>View subscriptions</Button></CardContent></Card></Grid>
   <Grid item xs={12}><Card variant="outlined"><CardContent><Typography variant="h6" fontWeight={700}>Your applications</Typography><Typography color="text.secondary" sx={{mb:2}}>Applications where your account currently has access.</Typography>{apps.length? <Grid container spacing={2}>{apps.map(a=><Grid item xs={12} sm={6} md={4} key={a.id}><Box sx={{p:2,border:'1px solid #e7eaf0',borderRadius:2}}><Typography fontWeight={700}>{a.name}</Typography><Typography variant="body2" color="text.secondary" sx={{my:1}}>{a.description}</Typography><Chip size="small" color="success" label="Access enabled"/><Box><Button href={a.domain} target="_blank" rel="noopener noreferrer">Open application</Button></Box></Box></Grid>)}</Grid>:<Typography color="text.secondary">No applications are currently enabled for this account.</Typography>}</CardContent></Card></Grid>
  </Grid>
 </Stack>;
}
