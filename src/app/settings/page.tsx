import type { Metadata } from "next";
import { PageHeader } from "@/components/common/page-header";
import { PhasePlaceholderCard } from "@/components/common/phase-placeholder-card";

export const metadata: Metadata = {
  title: "Settings",
};

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Simulator Settings & Data Storage"
        description="Configure measurement display preferences, inspect active unit standards (lb and in), and manage local data persistence."
        status={{ label: "Phase 8 Target", variant: "info" }}
      />
      <PhasePlaceholderCard
        moduleName="Preferences & Local Persistence"
        targetPhase="Phase 8"
        summary="Manage saved aircraft profiles and loading scenarios locally with schema-validated JSON import and export."
        plannedCapabilities={[
          "MVP measurement system standardized on pounds (lb) and inches (in).",
          "Local browser persistence isolated from domain calculations.",
          "Safe schema validation and recovery for stored or imported configurations.",
          "Future extensibility hook for metric units (kg and mm).",
        ]}
      />
    </div>
  );
}
