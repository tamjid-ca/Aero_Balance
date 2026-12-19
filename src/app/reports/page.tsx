import type { Metadata } from "next";
import { PageHeader } from "@/components/common/page-header";
import { PhasePlaceholderCard } from "@/components/common/phase-placeholder-card";

export const metadata: Metadata = {
  title: "Reports",
};

export default function ReportsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Educational PDF Reports"
        description="Generate printable, multi-page educational weight-and-balance summaries with itemized moments, envelope details, and safety notices."
        status={{ label: "Phase 9 Target", variant: "info" }}
      />
      <PhasePlaceholderCard
        moduleName="Weight & Balance Report Generator"
        targetPhase="Phase 9"
        summary="Build consistent, readable PDF reports mirroring calculated outputs, source citations or demonstration flags, and disclaimers."
        plannedCapabilities={[
          "Structured report header with aircraft profile, source reference, and timestamp.",
          "Full loading table showing weight, arm, moment, totals, and calculated CG.",
          "CG envelope plot summary and separated weight/CG validation outcomes.",
          "Prominent non-operational educational disclaimer and demo-data labels.",
        ]}
      />
    </div>
  );
}
