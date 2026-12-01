import React, { useState, useEffect } from 'react';
import Navbar2 from 'components/Navbar2';
import PageLoader from 'components/PageLoader';
import { useAuth } from 'util/auth';
import { useStripe } from 'util/StripeContext'; // Assumed path, adjust based on your project structure
import { requireAuth } from 'util/auth'; // Assumed path, adjust based on your project structure


function StripeLoader({ Component, pageProps }) {
    // const { loading } = useStripeSubscriptions();
    const { loading, products } = useStripe();
  
    const { authChecked, user } = useAuth(); // Destructure authChecked
  
    const [isReadyToShowContent, setIsReadyToShowContent] = useState(false);
  
  
  
    useEffect(() => {
  
      console.log("auth checked", authChecked)
  
      const readyToShowContent = !loading;
  
      setIsReadyToShowContent(readyToShowContent);
    }, [loading]);
  
    console.log("ready to show content", isReadyToShowContent)
  
    if (!isReadyToShowContent) {
      return (
        <div>
          <PageLoader />
        </div>
      );
    }
  
  
    return (
      <>
        <Navbar2
          color="default"
          logo="https://uploads.divjoy.com/logo.svg"
          logoInverted="https://uploads.divjoy.com/logo-white.svg"
        />
        <Component {...pageProps} />
      </>
    );
  }

  export default requireAuth(StripeLoader);
