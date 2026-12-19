import type { Metadata } from "next";
import { PageHeader } from "@/components/common/page-header";
import { SimulatorWorkspace } from "@/components/simulator/simulator-workspace";

export const metadata: Metadata = {
  title: "Loading Simulator",
};

export default function SimulatorPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="2D Interactive Loading Simulator"
        description="Visual aircraft cabin, baggage, cargo, and fuel placement synchronized in real time with station weights and CG shift."
        status={{ label: "Phase 6 Active", variant: "info" }}
      />
      <SimulatorWorkspace />
    </div>
  );
}
