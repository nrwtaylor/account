import { useEffect } from "react";
import { useRouter } from "next/router";
import Layout from "components/Layout";
import AuthForm from "components/AuthForm";
import { useAuth } from "util/auth";
import { safeNext } from "util/safeNext";

export default function AuthPage() {
  const router = useRouter();
  const { status } = useAuth();
  const { type, next } = router.query;
  const target = safeNext(typeof next === "string" ? next : null);          // same-origin paths only
  const query = target ? `?next=${encodeURIComponent(target)}` : "";

  // Once signed in (by any method, or already signed in), go back to the app that sent the user here.
  useEffect(() => {
    if (status !== "in") return;
    if (target) window.location.assign(target); else router.replace("/");
  }, [status]); // eslint-disable-line

  if (!["signin", "signup", "forgotpass"].includes(type)) return <Layout signedIn={false} />;
  return <Layout signedIn={false}><AuthForm type={type} query={query} /></Layout>;
}
