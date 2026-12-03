import { useRouter } from "next/router";
import Layout from "components/Layout";
import AuthForm from "components/AuthForm";

export default function AuthPage() {
  const router = useRouter();
  const { type } = router.query;
  if (!["signin", "signup", "forgotpass"].includes(type)) return <Layout signedIn={false} />;
  const { applicationId, redirectUri, state } = router.query;
  const sso = typeof applicationId === "string" && typeof redirectUri === "string";
  const query = sso ? `?${new URLSearchParams({ applicationId, redirectUri, ...(state ? { state } : {}) })}` : "";
  // When arriving from /sso, go back there once signed in so the code handoff can finish.
  const done = () => router.replace(sso ? `/sso${query}` : "/");
  return <Layout signedIn={false}><AuthForm type={type} onDone={done} query={query} /></Layout>;
}
