import type { Metadata } from "next";
import { PageHeader } from "@/components/common/page-header";
import { ScenarioWorkspace } from "@/components/scenarios/scenario-workspace";

export const metadata: Metadata = {
  title: "Scenarios",
};

export default function ScenariosPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Loading Scenarios & Comparison"
        description="Create, duplicate, edit, and compare multiple aircraft loading scenarios side by side to see how payload and fuel changes affect CG."
        status={{ label: "Phase 7 Active", variant: "info" }}
      />
      <ScenarioWorkspace />
    </div>
  );
}
