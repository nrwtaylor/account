import React from "react";
import Container from "@mui/material/Container";
import Accordion from "@mui/material/Accordion";
import AccordionSummary from "@mui/material/AccordionSummary";
import Typography from "@mui/material/Typography";
import AccordionDetails from "@mui/material/AccordionDetails";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import Section from "components/Section";
import SectionHeader from "components/SectionHeader";

function FaqSection(props) {
const items = [];;
  const derpitems = [

    {
      question: "How do I receive signals from a subscription?",
      answer:
        "Once you subscribe to a subscription on our platform, receiving signals is straightforward and user-friendly. Each time the chosen subscription experiences a change, we promptly send you an email notification.",
    },

    {
      question: "How much does a signal cost?",
      answer:
        "The cost of receiving our signals is based on a flat monthly rate, which varies depending on the subscription you choose to subscribe to.  You simply pay the monthly subscription fee for access to our algorithm-generated signals.  Our pricing model is designed to be transparent and straightforward, ensuring you can focus on getting what you want done."
    },
    
    {
      question: "What are the algorithmic strategies based on?",
      answer:
        "Our process for creating and selecting algorithmic trading strategies is a blend of science and innovation, drawing from mathematics, physics, hidden Markov models, artificial intelligence, and trend analysis of consumer trends. At the core of our approach is a clear performance benchmark that each strategy must aim to surpass, ensuring that we not only innovate but also deliver real results. We embark on strategy development by diving deep into data analysis and pattern recognition, leveraging sophisticated algorithms to forecast market movements. Our use of artificial intelligence and machine learning technologies plays a crucial role in refining these strategies, making them more adaptable and capable of anticipating future trends.",
    },
//    {
//      question: "What is your backtesting protocol?",
//      answer:"A pivotal aspect of our methodology is rigorous backtesting. We backtest each strategy to extensive testing against historical data, simulating its performance across various market conditions and time frames. Unlike the typical hedge fund we aim to backtest and show hypothetical performance data as far back as we can, so you can view performance through different market conditions. To enhance the depth and accuracy of our testing, we utilize sophisticated third-party software known for its advanced analytics and simulation capabilities. This software enables us to conduct more comprehensive and detailed analyses, ensuring our strategies are thoroughly evaluated from every angle. This intensive backtesting regime is critical to our strategy selection process, as it helps us identify the strategies that are most resilient and consistent in delivering superior performance compared to our benchmarks. ",
//    },


    {
      question: "Can I easily switch between subscriptions on the platform?",
      answer:
        "Absolutely! Our platform is designed with flexibility in mind, allowing you to take full control of your activities. If you come across a subscription that aligns with your goals, you can subscribe to the signal with just a click. Conversely, if a subscription no longer meets your expectations or you wish to explore different approaches, you can unsubscribe from it just as quickly. Moreover, our platform supports the integration of multiple subscriptions, enabling you to combine various techniques to tailor your experience precisely to your preferences. You're in complete command here—mix, match, activate, or deactivate subscriptions at your convenience to optimize your shared reality.",
    },


    {
      question: "What kind of support do I receive if I have questions about a signal or subscription?",
      answer:
        "We understand that navigating signals and subscriptions can sometimes be complex, which is why we offer comprehensive support to all our subscribers. Our dedicated support team is available to answer any questions you may have about interpreting a signal, implementing a subscription, or using our platform in general. Our goal is to empower you with the knowledge and support you need to confidently make informed decisions."
    },
  ];

  return (

   <>

        {items.map((item, index) => (
          <Accordion
            key={index}
            sx={{
              // Remove shadow
              boxShadow: "none",
              // Remove default divider
              "&:before": {
                display: "none",
              },
              // Add a custom divider
              "&:not(:last-child)": {
                borderBottom: (theme) => `1px solid ${theme.palette.divider}`,
              },
              // Remove top/bottom margin when expanded
              "&.Mui-expanded": {
                margin: `0 !important`,
              },
            }}
          >
            <AccordionSummary
              expandIcon={<ExpandMoreIcon />}
              aria-controls={`faq-panel-${index}`}
              sx={{
                // Increase height
                minHeight: "78px",
                // Remove top/bottom margin on summary
                // Results in smoother animation
                "& .MuiAccordionSummary-content": {
                  margin: "0 !important",
                },
              }}
            >
              <Typography variant="h6">{item.question}</Typography>
            </AccordionSummary>
            <AccordionDetails id={`faq-panel-${index}`}>
              <Typography>{item.answer}</Typography>
            </AccordionDetails>
          </Accordion>
        ))}
</>
  );
}

export default FaqSection;
