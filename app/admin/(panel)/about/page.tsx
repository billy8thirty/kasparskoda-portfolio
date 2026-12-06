import { getAbout, getSettings } from "@/lib/site";
import AboutEditor from "@/components/admin/AboutEditor";

export default async function AdminAbout() {
  const [about, settings] = await Promise.all([getAbout(), getSettings()]);
  return <AboutEditor about={about} settings={settings} />;
}
