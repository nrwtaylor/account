import Head from "next/head";
import { CssBaseline, ThemeProvider, createTheme } from "@mui/material";
import { AuthProvider } from "util/auth";

const theme = createTheme({ palette: { primary: { main: "#1b5e9b" } }, shape: { borderRadius: 8 } });

export default function App({ Component, pageProps }) {
  // `bare` pages (the bridge) skip the UI and auth providers entirely.
  if (Component.bare) return <Component {...pageProps} />;
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Head>
        <title>{process.env.NEXT_PUBLIC_SITE_NAME || "Account"}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="robots" content="noindex" />
      </Head>
      <AuthProvider><Component {...pageProps} /></AuthProvider>
    </ThemeProvider>
  );
}
