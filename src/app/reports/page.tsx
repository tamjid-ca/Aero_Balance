import type { Metadata } from "next";
import { PageHeader } from "@/components/common/page-header";
import { ReportWorkspace } from "@/components/reports/report-workspace";

export const metadata: Metadata = {
  title: "Reports",
};

export default function ReportsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Educational PDF Reports"
        description="Generate printable, multi-page educational weight-and-balance summaries with itemized moments, envelope details, and safety notices."
        status={{ label: "Phase 9 Active", variant: "info" }}
      />
      <ReportWorkspace />
    </div>
  );
}
