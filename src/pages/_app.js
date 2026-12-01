import React from 'react';
import { AuthProvider } from 'util/auth';
import { ThemeProvider } from 'util/theme';
import '../index.css';
import { CssBaseline } from '@mui/material';
import AccountLayout from 'components/AccountLayout';
export default function App({Component,pageProps}) {
 return <ThemeProvider><CssBaseline/><AuthProvider><AccountLayout><Component {...pageProps}/></AccountLayout></AuthProvider></ThemeProvider>;
}
