import { useRouter } from "next/router";
import Layout from "components/Layout";
import { Status, Loading } from "components/Status";
import { useState } from "react";
import { useRequireAuth } from "util/auth";
import SettingsGeneral from "components/SettingsGeneral";
import SettingsSecurity from "components/SettingsSecurity";
import SettingsSubscriptions from "components/SettingsSubscriptions";
import SettingsBilling from "components/SettingsBilling";
import SettingsApiKey from "components/SettingsApiKey";

const sections = { general: SettingsGeneral, security: SettingsSecurity, subscriptions: SettingsSubscriptions, billing: SettingsBilling, apikey: SettingsApiKey };

export default function Settings() {
  const { user } = useRequireAuth();
  const { query } = useRouter();
  const [status, setStatus] = useState(null);
  const Section = sections[query.section];
  if (!user) return <Layout><Loading /></Layout>;
  return <Layout><Status status={status} />{Section ? <Section onStatus={setStatus} /> : null}</Layout>;
}
