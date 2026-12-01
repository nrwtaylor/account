import React, {useEffect, useState} from "react";
import Meta from "components/Meta";
import DashboardSection2 from "components/DashboardSection2";
import DashboardSection from "components/DashboardSection";
import { requireAuth, useAuth } from "util/auth";
import { isAdminUser } from "util/auth";
import {useRouter } from "next/router";
import { useAdmin } from "util/db";

function DashboardPage(props) {
  const { user, authChecked } = useAuth(); // Assuming useAuth also provides `authChecked`
  const router = useRouter();

  // `adminLoading` is true by default until `useAdmin` completes its check
  const { isAdmin, isLoading: adminLoading, error } = useAdmin(user?.uid);

  // Track whether we are still loading either auth or admin status
  const [isLoading, setIsLoading] = useState(true);

  console.log("dashboard user", user)
  console.log("dashboard is admin", isAdmin)

  useEffect(() => {
    // Ensure auth check is completed and user is defined
    if (authChecked && !adminLoading) {
      // If not an admin, redirect
      if (!isAdmin) {
       

        router.replace("/unauthorized");
      } else {
        setIsLoading(false); // Admin is authenticated, allow rendering
      }
    }
  }, [authChecked, adminLoading, isAdmin, router]);

  if (isLoading || adminLoading) {
    return null; // Show a loader or return null explicitly
  }

  return (
    <>

      <Meta title="Dashboard" />
      <DashboardSection2
        bgColor="default"
        size="medium"
        bgImage=""
        bgImageOpacity={1}
        title="Dashboard"
        subtitle=""
       
      />

    </>
  );
}



export default requireAuth(DashboardPage);
