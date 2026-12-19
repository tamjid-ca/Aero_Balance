import type { Metadata } from "next";
import { PageHeader } from "@/components/common/page-header";
import { EnvelopeWorkspace } from "@/components/envelope/envelope-workspace";

export const metadata: Metadata = {
  title: "CG Envelope",
};

export default function EnvelopePage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="CG Envelope & Limit Validation"
        description="Inspect weight-varying polygonal CG boundaries, current loading operating point, and independent weight versus CG limit diagnostics."
        status={{ label: "Phase 5 Active", variant: "info" }}
      />
      <EnvelopeWorkspace />
    </div>
  );
}
