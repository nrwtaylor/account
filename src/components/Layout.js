import Link from "next/link";
import { useRouter } from "next/router";
import { AppBar, Toolbar, Typography, Button, Container, Box, Tabs, Tab } from "@mui/material";
import { useAuth } from "util/auth";

const nav = [["Overview", "/"], ["Profile", "/settings/general"], ["Security", "/settings/security"],
  ["Subscriptions", "/settings/subscriptions"], ["Billing", "/settings/billing"], ["API key", "/settings/apikey"]];

export default function Layout({ children, signedIn = true }) {
  const { user, signout } = useAuth();   // user is null until signed in
  const { asPath, pathname } = useRouter();
  const current = nav.find(([, p]) => p === (pathname === "/settings/[section]" ? asPath : pathname));
  return (
    <>
      <AppBar position="static" color="default" elevation={0} sx={{ borderBottom: 1, borderColor: "divider" }}>
        <Toolbar>
          <Typography variant="h6" sx={{ flexGrow: 1 }}>{process.env.NEXT_PUBLIC_SITE_NAME || "Account"}</Typography>
          {user && <><Typography variant="body2" sx={{ mr: 2, display: { xs: "none", sm: "block" } }}>{user.email}</Typography>
            <Button onClick={signout}>Sign out</Button></>}
        </Toolbar>
        {signedIn && user && (
          <Tabs value={current ? current[1] : false} variant="scrollable" scrollButtons="auto" aria-label="Account sections">
            {nav.map(([label, href]) => <Tab key={href} label={label} value={href} component={Link} href={href} />)}
          </Tabs>
        )}
      </AppBar>
      <Container maxWidth="md" sx={{ py: 4 }}><Box component="main">{children}</Box></Container>
    </>
  );
}
