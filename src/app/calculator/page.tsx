import type { Metadata } from "next";
import { CalculatorWorkspace } from "@/components/calculator/calculator-workspace";
import { PageHeader } from "@/components/common/page-header";

export const metadata: Metadata = {
  title: "Weight & Balance Calculator",
};

export default function CalculatorPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Weight & Balance Calculator"
        description="Configure empty aircraft baseline and station loads to observe real-time changes in total weight, total moment, zero-fuel values, and longitudinal CG."
        status={{ label: "Phase 4 Active", variant: "info" }}
      />
      <CalculatorWorkspace />
    </div>
  );
}
