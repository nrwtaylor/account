import React from "react";
import Box from "@mui/material/Box";

import LongContentStackr from "components/LongContentStackr";

function ResultsDisclosure(props) {

return (<><LongContentStackr>{props?.children}</LongContentStackr></>);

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
   <h3>
      About the results you see on this Web site</h3>
    <p>
      Past results are not necessarily indicative of future results.
    </p>
    <p>
      These results are based on simulated or hypothetical performance results that have certain inherent limitations. Unlike the results shown in an actual performance record, these results do not represent actual trading. Also, because these trades have not actually been executed, these results may have under-or over-compensated for the impact, if any, of certain market factors, such as lack of liquidity. Simulated or hypothetical trading programs in general are also subject to the fact that they are designed with the benefit of hindsight. No representation is being made that any account will or is likely to achieve profits or losses similar to these being shown.
    </p>
    <p>
      In addition, hypothetical trading does not involve financial risk, and no hypothetical trading record can completely account for the impact of financial risk in actual trading. For example, the ability to withstand losses or to adhere to a particular trading program in spite of trading losses are material points which can also adversely affect actual trading results. There are numerous other factors related to the markets in general or to the implementation of any specific trading program, which cannot be fully accounted for in the preparation of hypothetical performance results and all of which can adversely affect actual trading results.
    </p>
    <h3>
      Material assumptions and methods used when calculating results
    </h3>
    <p>
      The following are material assumptions used when calculating any hypothetical monthly results that appear on our web site.
    </p>
    <ul id="matAssum">
      <li>
        <b>Profits are reinvested.</b> We assume profits (when there are profits) are reinvested in the trading strategy.
      </li>
      <li>
        <b>Starting investment size.</b> For any trading strategy on our site, hypothetical results are based on the assumption that you invested the starting amount shown on the strategy's performance chart. In some cases, nominal dollar amounts on the equity chart have been re-scaled downward to make current go-forward trading sizes more manageable. In these cases, it may not have been possible to trade the strategy historically at the equity levels shown on the chart, and a higher minimum capital was required in the past.
      </li>
      <li>
        <b>All fees are included.</b> When calculating cumulative returns, we try to estimate and include all the fees a typical trader incurs when AutoTrading using AutoTrade technology. This includes the subscription cost of the strategy, plus any per-trade AutoTrade fees, plus estimated broker commissions if any.
      </li>
      <li>
        <b>&quot;Max Drawdown&quot; Calculation Method.</b> We calculate the <i>Max Drawdown</i> statistic as follows. Our computer software looks at the equity chart of the system in question and finds the largest percentage amount that the equity chart ever declines from a local &quot;peak&quot; to a subsequent point in time (thus this is formally called &quot;Maximum Peak to Valley Drawdown.&quot;) While this is useful information when evaluating trading systems, you should keep in mind that past performance does not guarantee future results. Therefore, future drawdowns may be larger than the historical maximum drawdowns you see here.
      </li>
    </ul>
    <h3>
      Trading is risky
    </h3>
    <p>
      There is a substantial risk of loss in futures and forex trading. Online trading of stocks and options is extremely risky. Assume you will lose money. Don't trade with money you cannot afford to lose.
    </p>    </Box>
  );
}

export default ResultsDisclosure;
