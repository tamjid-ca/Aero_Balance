import type { Metadata } from "next";
import { PageHeader } from "@/components/common/page-header";
import { SettingsWorkspace } from "@/components/settings/settings-workspace";

export const metadata: Metadata = {
  title: "Settings",
};

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Simulator Settings & Data Storage"
        description="Configure measurement display preferences, inspect active unit standards (lb and in), and manage local data persistence."
        status={{ label: "Phase 8 Active", variant: "info" }}
      />
      <SettingsWorkspace />
    </div>
  );
}
