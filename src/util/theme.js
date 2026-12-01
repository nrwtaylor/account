import React, { useEffect, useLayoutEffect, useState } from "react";
import { CacheProvider } from "@emotion/react";
import createCache from "@emotion/cache";
import {
  createTheme,
  ThemeProvider as MuiThemeProvider,
  responsiveFontSizes
} from "@mui/material/styles";
import { deepmerge } from "@mui/utils";
import * as colors from "@mui/material/colors";
import CssBaseline from "@mui/material/CssBaseline";
import useMediaQuery from "@mui/material/useMediaQuery";
import useLocalStorageState from "use-local-storage-state";

const clientEmotionCache = createEmotionCache();



const themeConfig = {
  light: {
    palette: {
      mode: "light",
      primary: {
        main: "#32302f",
      },
      secondary: {
        main: colors.pink["500"],
      },
      background: {
        default: "#fcfcfc",
        paper: "#fff",
      },
      text: {
        primary: "#32302f", // Default text color
        // Add secondary and disabled text colors as needed
      },
    },
  },

  // Example theme (you can have more than just light/dark)
  // Switch to this theme by calling `theme.set("wacky")` in a component
  wacky: {
    palette: {
      mode: "light",
      primary: {
        main: colors.purple["300"],
      },
    },
    typography: {
      // This font will only be applied if you remove `fontFamily`
      // from the `shared` object below and specify it in each theme
      fontFamily: '"Comic Sans MS", "Comic Sans',
    },
  },

  // Values shared by all themes
  // These will be merged into the current theme
  shared: {
    typography: {
      fontSize: 13,
 
      // fontFamily: '"Roboto", "Helvetica", "Arial", sans-serif',
      fontFamily: '"Roboto", "Helvetica", "Arial", sans-serif',
      h1: {
        fontFamily: '"Montserrat Alternates"", sans-serif', // Specific font for h1
        color: '#32302f', 
        fontWeight:'600',
      },
      h2: {
        fontFamily: '"Montserrat Alternates", sans-serif', // Specific font for h2
        color: '#32302f', 
        fontWeight:'8900',
      },
      // Uncomment to make button lowercase
      // button: { textTransform: "none" },
    },
    breakpoints: {
      values: {
        xs: 0,
        sm: 600,
        md: 900,
        lg: 1200,
        xl: 1536,
      },
    },
    // Customize specific components
    // Docs: https://mui.com/material-ui/customization/theme-components/
    components: {
      // Customize global style component
      MuiCssBaseline: {
        styleOverrides: (theme) => ({
          "#__next": {
            // Flex column that is height
            // of viewport so that footer
            // can push self to bottom by
            // with auto margin-top
            minHeight: "100vh",
            display: "flex",
            flexDirection: "column",
            // Prevent child elements from
            // shrinking when content
            // is taller than the screen
            // (quirk of flex parent)
            "& > *": {
              flexShrink: 0,
            },
          },
          'a': { // Targeting anchor tags globally
            textDecoration: 'underline', // Example to remove underline from all links
            color: 'inherit', // Links will inherit color from their parent by default
            '&:hover': {
              textDecoration: 'underline', // Only underline on hover
              // color: 'textSecondary',
            },
          },


        }),
      },
      // Customize Link component
      MuiLink: {
        defaultProps: {
          // Only underline links on hover
          underline: "hover",
        },
      },
  

      MuiCard: {
        styleOverrides: {
          root: { // Target the root element of the Card
            elevation: 0, // Set elevation to 0
            border: '1px solid #b8b8b8', // Apply a 1px solid border with the color #32302f
            // If you want to ensure that the Card component does not have any shadow, you might omit elevation here
            // since elevation is more of a prop than a CSS style. Instead, ensure you do not set any elevation prop on the Card component in your JSX or set it to 0 explicitly.
          },
        },
      },


      MuiButton: {
        defaultProps: {
          disableRipple: true,
        },
        styleOverrides: {
          contained: {
              borderRadius:'25px',
              boxShadow: "none",
      
            backgroundColor:"#32302f"
          },
          sizeLarge: {
            height: "48px",
          },
        },
      },
  
    },
  },
};

export const ThemeProvider = (props) => {
 // Create theme object from light theme configuration and shared values
 let theme = createTheme(deepmerge(themeConfig.light, themeConfig.shared));













 // Apply responsive font sizes
 theme = responsiveFontSizes(theme);

  // Get emotion cache passed down from `_document.js` if this is a server render
  // Otherwise use client-side emotion cache
  const emotionCache = props.serverEmotionCache || clientEmotionCache;

  return (
    <CacheProvider value={emotionCache}>
      <MuiThemeProvider theme={theme}>
        {/* Set global MUI styles */}
        <CssBaseline />
        {props.children}
      </MuiThemeProvider>
    </CacheProvider>
  );
};

export function createEmotionCache() {
  const isBrowser = typeof document !== "undefined";
  let insertionPoint;

  if (isBrowser) {
    // Inject styles at the emotion-insertion-point meta tag
    // so they can be overridden by other libraries that insert at the end of <head>
    const emotionInsertionPoint = document.querySelector(
      'meta[name="emotion-insertion-point"]'
    );

    insertionPoint = emotionInsertionPoint ?? undefined;
  }

  return createCache({ key: "mui-style", insertionPoint });
}
