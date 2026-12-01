import React, { useState } from "react";

import { useRouter } from "next/router";

import AppBar from "@mui/material/AppBar";
import Container from "@mui/material/Container";
import Toolbar from "@mui/material/Toolbar";
import Link from "next/link";
import Button from "@mui/material/Button";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import NightsStayIcon from "@mui/icons-material/NightsStay";
import WbSunnyIcon from "@mui/icons-material/WbSunny";
import MenuIcon from "@mui/icons-material/Menu";
import Drawer from "@mui/material/Drawer";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemText from "@mui/material/ListItemText";
import Section from "components/Section";
import { useAuth } from "util/auth";
import { useTheme } from "@mui/material/styles";
import { Alert, Typography } from "@mui/material";
import Popover from "@mui/material/Popover";
import { useAdmin } from "util/db";

function Navbar2(props) {
const router = useRouter();
  const theme = useTheme();
  const auth = useAuth();
  const { user } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [menuState, setMenuState] = useState(null);
  const { isAdmin, isLoading: adminLoading, error } = useAdmin(user?.uid);

  // Use inverted logo if specified
  // and we are in dark mode
  const logo =
    props.logoInverted && theme.name === "dark"
      ? props.logoInverted
      : props.logo;

  const handleOpenMenu = (event, id) => {
    // Store clicked element (to anchor the menu to)
    // and the menu id so we can tell which menu is open.
    setMenuState({ anchor: event.currentTarget, id });
  };

  const handleCloseMenu = () => {
    setMenuState(null);
  };

  return (
    <Section
      bgColor={props.color}
      size="auto"
      sx={{ backgroundColor: "transparent", zIndex: "99" }}
    >
      {!adminLoading && isAdmin && (
        <Toolbar
          sx={{
            backgroundColor: "black",
            display: "flex",
            justifyContent: "flex-end",
          }}
        >
          <Link href="/dashboard" passHref={true} legacyBehavior={true}>
            <Button variant="contained">Admin Dashboard</Button>
          </Link>
        </Toolbar>
      )}

      <AppBar position="static" color="transparent" elevation={0}>
        <Container disableGutters={true}>
          <Toolbar>
            {/* Logo/Brand - Left Aligned */}
            <Link style={{ textDecoration: "none" }} href="/">
              <Typography
                sx={{ fontFamily: "Montserrat Alternates", fontWeight: "700" }}
                variant="h4"
              >
                stackr
                {/* you<span style={{ fontWeight: "500" }}>Vest.ai</span> */}
              </Typography>
            </Link>

            {/* Spacer to push content to center and right */}
            <Box sx={{}} />

            {/* Centered Links */}
            <Box
              sx={{ display: "flex", justifyContent: "center", flexGrow: 1 }}
            >
              <Link href="/invites" passHref={true} legacyBehavior={true}>
                <Button variant="" component="a" sx={{ textTransform: "none" }}>
                  <Box
                    sx={{
                      display: { xs: "none", sm: "inline" }, // Hide on extra small screens
                    }}
                  >
                    Find An Invite
                  </Box>
                  <Box
                    sx={{
                      display: { xs: "inline", sm: "none" }, // Show on extra small screens
                    }}
                  >
                    Invites
                  </Box>

                  {/*      Find An Invite */}
                </Button>
              </Link>

              <Link href="/about" passHref={true} legacyBehavior={true}>
                <Button variant="" component="a" sx={{ textTransform: "none" }}>
                  About
                </Button>
              </Link>
            </Box>

            {/*            <Box sx={{ ml: "auto", display: { md: "block", xs: "none" } }}>*/}
            <Box sx={{ ml: "auto", display: "block" }}>
              {!auth.user && (
                <>
                  <Link
href={`/auth/signin?next=${router.asPath}`}
                    passHref={true}
                    legacyBehavior={true}
                  >
                    <Button component="a" color="inherit">
                      Log in
                    </Button>
                  </Link>

                  <Link
                    href="/auth/signup"
                    passHref={true}
                    legacyBehavior={true}
                  >
                    <Button
                      component="a"
                      variant="contained"
                      color="primary"
                      sx={{
                        ml: 1,
                        display: { xs: "none", sm: "inline-flex" }, // Hide on extra small screens
                      }}
                    >
                      Get Started
                    </Button>
                  </Link>
                </>
              )}

              {auth.user && (
                <>
                  <Button
                    color="inherit"
                    aria-label="Account"
                    aria-controls="account-menu"
                    aria-haspopup="true"
                    onClick={(event) => {
                      handleOpenMenu(event, "account-menu");
                    }}
                  >
                    Account
                    <ExpandMoreIcon />
                  </Button>
                  <Menu
                    // PaperProps={{
                    //   style: {
                    //        width: "60%",
                    //        maxWidth: "100%",
                    //        left: 0,
                    //        right: 0,
                    //        border:'1px solid grey'
                    //      }
                    //    }}
                    // elevation={0}
                    //  marginThreshold={0}
                    id="account-menu"
                    open={
                      menuState && menuState.id === "account-menu"
                        ? true
                        : false
                    }
                    anchorEl={menuState && menuState.anchor}
                    onClick={handleCloseMenu}
                    onClose={handleCloseMenu}
                    keepMounted={true}
                    anchorOrigin={{
                      vertical: "bottom",
                      horizontal: "center",
                    }}
                    transformOrigin={{
                      vertical: "top",
                      horizontal: "center",
                    }}
                  >
                    <div>
                      <Link
                        href="/active"
                        passHref={true}
                        legacyBehavior={true}
                      >
                        <MenuItem component="a">Your Subscriptions</MenuItem>
                      </Link>

                      <Link
                        href="/settings/general"
                        passHref={true}
                        legacyBehavior={true}
                      >
                        <MenuItem component="a">Settings</MenuItem>
                      </Link>
                      <Divider />
                      <MenuItem
                        onClick={(event) => {
                          auth.signout();
                        }}
                      >
                        Signout
                      </MenuItem>
                    </div>
                  </Menu>
                </>
              )}

              {/* <IconButton
                color="inherit"
                onClick={theme.toggle}
                style={{ opacity: 0.6 }}
                size="large"
              >
                {theme.name === "dark" && <NightsStayIcon />}

                {theme.name !== "dark" && <WbSunnyIcon />}
              </IconButton> */}
            </Box>
          </Toolbar>
        </Container>
      </AppBar>
      <Drawer
        anchor="right"
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
      >
        <List onClick={() => setDrawerOpen(false)} sx={{ width: "250px" }}>
          <Link href="/about" passHref={true} legacyBehavior={true}>
            <ListItem component="a" button={true}>
              <ListItemText>About</ListItemText>
            </ListItem>
          </Link>
          <Link href="/pricing" passHref={true} legacyBehavior={true}>
            <ListItem component="a" button={true}>
              <ListItemText>Pricing</ListItemText>
            </ListItem>
          </Link>
          <Link href="/faq" passHref={true} legacyBehavior={true}>
            <ListItem component="a" button={true}>
              <ListItemText>FAQ</ListItemText>
            </ListItem>
          </Link>
          <Link href="/contact" passHref={true} legacyBehavior={true}>
            <ListItem component="a" button={true}>
              <ListItemText>Contact</ListItemText>
            </ListItem>
          </Link>
          <ListItem
            button={true}
            component="a"
            href="https://medium.com"
            target="_blank"
            rel="noreferrer"
          >
            <ListItemText>Blog</ListItemText>
          </ListItem>

          {!auth.user && (
            <>
              <Link 
href={`/auth/signin?next=${router.asPath}`}
 passHref={true} legacyBehavior={true}>
                <ListItem component="a" button={true}>
                  <ListItemText>Log in</ListItemText>
                </ListItem>
              </Link>
              <ListItem>
                <Link href="/auth/signup" passHref={true} legacyBehavior={true}>
                  <Button component="a" variant="contained" color="primary">
                    Get Started
                  </Button>
                </Link>
              </ListItem>
            </>
          )}

          {auth.user && (
            <>
              <Link
                href="/settings/general"
                passHref={true}
                legacyBehavior={true}
              >
                <ListItem component="a" button={true}>
                  <ListItemText>Settings</ListItemText>
                </ListItem>
              </Link>
              <Divider />
              <ListItem
                button={true}
                onClick={(event) => {
                  auth.signout();
                }}
              >
                <ListItemText>Sign out</ListItemText>
              </ListItem>
            </>
          )}

          {/* <ListItem>
            <IconButton
              color="inherit"
              onClick={theme.toggle}
              style={{ opacity: 0.6 }}
              size="large"
            >
              {theme.name === "dark" && <NightsStayIcon />}

              {theme.name !== "dark" && <WbSunnyIcon />}
            </IconButton>
          </ListItem> */}
        </List>
      </Drawer>
    </Section>
  );
}

export default Navbar2;
