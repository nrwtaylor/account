import React from 'react';
import Link from 'next/link';
import {useRouter} from 'next/router';
import {AppBar,Toolbar,Box,Button,Container,Typography,Stack} from '@mui/material';
import {useAuth} from 'util/auth';
const items=[['Overview','/'],['Profile','/settings/profile'],['Security','/settings/security'],['Subscriptions','/settings/subscriptions'],['Billing','/settings/billing'],['Applications','/settings/applications'],['Preferences','/settings/preferences']];
export default function AccountLayout({children}) {
 const {user,signout}=useAuth(); const router=useRouter();
 const authPage=router.pathname.startsWith('/auth');
 return <Box sx={{minHeight:'100vh',bgcolor:'#f6f7fb',color:'#172033'}}>
  <AppBar position="sticky" elevation={0} color="inherit" sx={{borderBottom:'1px solid #e7eaf0',bgcolor:'#fff'}}>
   <Toolbar sx={{maxWidth:1200,width:'100%',mx:'auto',px:{xs:2,md:3},gap:3}}>
    <Typography component={Link} href="/" sx={{fontSize:24,fontWeight:800,color:'#172033',textDecoration:'none',letterSpacing:-1}}>Account<span style={{color:'#5268e8'}}>.</span></Typography>
    <Box sx={{flex:1}}/>
    {user&&!authPage?<Stack direction="row" spacing={1} alignItems="center"><Typography variant="body2" sx={{display:{xs:'none',sm:'block'}}}>{user.email}</Typography><Button onClick={async()=>{await signout();router.push('/auth/signin')}} color="inherit">Sign out</Button></Stack>:<Button component={Link} href="/auth/signin" variant="contained">Sign in</Button>}
   </Toolbar>
  </AppBar>
  {user&&!authPage&&<Box sx={{bgcolor:'#fff',borderBottom:'1px solid #e7eaf0'}}><Container maxWidth="lg"><Stack direction="row" spacing={1} sx={{overflowX:'auto',py:1}}>{items.map(([label,href])=><Button key={href} component={Link} href={href} size="small" color={router.asPath===href?'primary':'inherit'} sx={{whiteSpace:'nowrap'}}>{label}</Button>)}</Stack></Container></Box>}
  <Container maxWidth="lg" sx={{py:{xs:3,md:5}}}>{children}</Container>
  <Box component="footer" sx={{py:3,textAlign:'center',color:'text.secondary',fontSize:13}}>Account · Central identity and application access</Box>
 </Box>;
}
