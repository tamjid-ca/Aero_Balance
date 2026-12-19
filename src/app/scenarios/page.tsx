import type { Metadata } from "next";
import { PageHeader } from "@/components/common/page-header";
import { PhasePlaceholderCard } from "@/components/common/phase-placeholder-card";

export const metadata: Metadata = {
  title: "Scenarios",
};

export default function ScenariosPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Loading Scenarios & Comparison"
        description="Create, duplicate, and compare multiple aircraft loading scenarios side by side to see how payload and fuel changes affect CG."
        status={{ label: "Phase 7 Target", variant: "info" }}
      />
      <PhasePlaceholderCard
        moduleName="Scenario Comparison Workspace"
        targetPhase="Phase 7"
        summary="Isolate independent loading configurations and compute exact deltas for weight, moment, CG, and envelope evaluation."
        plannedCapabilities={[
          "Immutable scenario creation, duplication, and editing without cross-mutation.",
          "Side-by-side comparison of weight, moment, CG shift, and validation status.",
          "Clear delta metrics derived exclusively from the pure calculation engine.",
          "Local persistence and restoration planned for Phase 8.",
        ]}
      />
    </div>
  );
}
