import { SettingsView } from "@/components/settings/SettingsView";

export const metadata = {
  title: "Settings — 365",
  description: "Account synchronization, backups, exports, and timezone preferences.",
};

export default function SettingsPage() {
  return <SettingsView />;
}
