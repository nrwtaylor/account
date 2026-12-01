import { useEffect } from "react";
import { useRouter } from "next/router";
import analyticsInit from "analytics";
import googleAnalyticsPlugin from "@analytics/google-analytics";

// Initialize analytics and plugins
// Documentation: https://getanalytics.io

const analyticsFlag = false;
const analytics = analyticsFlag ? analyticsInit({
  debug: process.env.NODE_ENV !== "production",
  plugins: [
    googleAnalyticsPlugin({
      measurementIds: process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID,
    }),
  ],
}) : false;

// Track pageview on route change
export function Analytics() {
  const router = useRouter();

  useEffect(() => {


    analytics.page();


  }, [router.asPath]);

  return null;
}

export default analytics;
