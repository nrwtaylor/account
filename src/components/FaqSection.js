import React from "react";
import Container from "@mui/material/Container";
import Accordion from "@mui/material/Accordion";
import AccordionSummary from "@mui/material/AccordionSummary";
import Typography from "@mui/material/Typography";
import AccordionDetails from "@mui/material/AccordionDetails";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import Section from "components/Section";
import SectionHeader from "components/SectionHeader";

import FaqSectionStackr from "components/FaqSectionStackr";

function FaqSection(props) {
  const items = [
    {
      question: "How do I receive signals from a subscription?",
      answer:
        "Once you subscribe, signals start flowing automatically. Signals are continuous streams of information from that subscription's source—they're always monitoring. You won't receive every signal as a notification. Instead, you define alerts to filter which signals matter to you. When a signal crosses your alert threshold, it creates an event and you can receive an email notification. You control what triggers notifications by customizing your alert conditions.",
    },

    {
      question: "What's the difference between a signal and an alert?",
      answer:
        "A signal is information coming from a source—like temperature readings from a sensor or news updates from websites. Signals flow continuously whether you're watching or not. An alert is a rule you create to monitor those signals for specific conditions. You might set an alert for when temperature drops too low, when text descriptions change, or when values rise too quickly. Alerts filter the signal stream and create events when your conditions are met.",
    },

    {
      question: "What's an event?",
      answer:
        "An event is something that happens or will happen at a specific place and time. Events come in two forms: records of when alerts fire (like \"fish tank temperature dropped to 65°F at 3:15 PM\"), and actual occurrences you're tracking (like \"concert on Friday at 8 PM downtown\"). Both are events. Future events can have changing details—dates might shift, forecasts might update—but they remain the same event with updated information.",
    },

    {
      question: "How do reminders work?",
      answer:
        "Reminders are alerts set to notify you at a specific time before an event. If you have a concert event on Friday at 8 PM, you might set a reminder alert for a number of days before the concert. When that time arrives, the reminder fires and creates an event record in your subscription. Reminders help you prepare for upcoming events by triggering notifications at times you choose.",
    },

    {
      question: "Can I customize my alerts?",
      answer:
        "Yes. For each signal in your subscription, you can set alert conditions: high thresholds, low thresholds, lost data, or text changes. You decide what matters—maybe you only care when temperature goes above 80°F or below 60°F, or when event descriptions are updated. You can also choose whether to receive email notifications when alerts fire. Adjust your alert rules anytime to match what you want to track.",
    },

    {
      question: "What are email digests?",
      answer:
        "Email digests are daily summaries of events anticipated for that day. If you have upcoming events scheduled, the digest shows you what's coming so you can prepare. Digests are separate from individual alert notifications—you receive them once per day if there are events to preview. You control whether you receive digests through your email feed settings for each subscription.",
    },

    {
      question: "How much does a subscription cost?",
      answer:
        "Each subscription has a flat monthly fee. There are no per-signal or per-alert charges—once subscribed, you receive all signals from that source and can set unlimited alerts at no additional cost. Pricing varies by subscription type. You pay monthly for continuous access to the signal stream and all the alert customization features.",
    },

    {
      question: "What are the subscriptions based on?",
      answer:
        "Subscriptions use algorithms that analyze data using mathematical models, pattern recognition, and machine learning. Different subscriptions monitor different sources—some track numerical data like temperature or prices, others monitor text sources like news sites or event calendars. Each subscription continuously processes its sources and outputs signals. The algorithms identify patterns, detect changes, and provide the raw signal streams you can then filter with your alerts.",
    },

    {
      question: "Can I manage multiple subscriptions?",
      answer:
        "Yes. You can subscribe to as many sources as you want and run them simultaneously. Each subscription operates independently with its own signal stream and alert settings. You might combine a weather subscription with an event tracker and a price monitor—all feeding into your event stack. Subscribe or unsubscribe anytime from the Billing tab in your Settings to adjust which signal sources you're monitoring.",
    },

    {
      question: "What kind of support is available?",
      answer:
        "Our support team helps you understand signals, configure alerts, and interpret events. Whether you need help setting up alert thresholds, understanding why an alert fired, or managing your subscriptions, we're available to assist. We can guide you through customizing your alerts, adjusting email preferences, and making sense of the events in your stack.",
    },

    {
      question: "What happens to signals that don't trigger alerts?",
      answer:
        "They continue flowing but aren't recorded as events. Only signals that cross your defined alert thresholds create event records in your stack. This keeps your event history focused on what matters to you. You can adjust your alert conditions anytime to capture different signal behaviors—tightening thresholds to reduce events or loosening them to catch more.",
    },

    {
      question: "How quickly are notifications sent?",
      answer:
        "When an alert fires, email notifications are sent immediately—typically within seconds. This ensures you're informed as soon as signal conditions you care about are met. For time-sensitive situations like rapid temperature changes or breaking news updates, real-time notifications let you respond quickly. Daily digest emails arrive each morning if you have events scheduled for that day.",
    },
  ];

  return (
    <>
      <FaqSectionStackr
        bgColor="default"
        size="medium"
        bgImage=""
        bgImageOpacity={1}
        title="Frequently Asked Questions"
        subtitle=""
      />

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
