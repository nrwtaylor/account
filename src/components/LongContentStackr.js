import React from "react";
import Box from "@mui/material/Box";

function ResultsDisclosure(props) {
  return (
    <Box
      sx={(theme) => ({
        // Style nested elements so that long-form
        // content doesn't have to use MUI components.
        ...theme.typography.body1,
        "& h1": {
          ...theme.typography.h4,
          fontWeight: 600,
        },
        "& h2": {
          ...theme.typography.h5,
          fontWeight: 600,
        },
        "& h3": {
          ...theme.typography.h6,
          fontWeight: 600,
        },
        "& a": {
          color: "primary.main",
          textDecoration: "none",
          "&:hover": {
            textDecoration: "underline",
          },
        },
      })}
    >
      {props.children}
      <h3>About This Site</h3>
      <p>
        We aggregate information from third-party sources and do our best to keep it accurate and up-to-date, but we can't guarantee the completeness, reliability, or availability of content from external sources. You should not rely solely on information from this site for important decisions. Please verify details independently and consult qualified professionals before taking action.
      </p>
      <p>
        We're not responsible for issues that may arise from using this site, including: technical difficulties affecting registration or participation; inaccuracies in information from third-party sources (such as event dates, times, or locations); content that becomes outdated between our monitoring checks; or disputes between users and event organizers or other third parties.
      </p>
      <p>
        The monitoring services and alerts provided are for informational purposes only. Use this site and its content at your own discretion and risk.
      </p>
    </Box>
  );
}

export default ResultsDisclosure;
