import type { Metadata } from "next";
import { AircraftWorkspace } from "@/components/aircraft/aircraft-workspace";
import { PageHeader } from "@/components/common/page-header";

export const metadata: Metadata = {
  title: "Aircraft Profiles",
};

export default function AircraftPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Aircraft Profiles & Configuration"
        description="Select a clearly marked fictional demonstration aircraft or configure your own source-documented airframe, stations, weight limits, and polygonal CG envelopes."
        status={{ label: "Phase 2 Active", variant: "info" }}
      />
      <AircraftWorkspace />
    </div>
  );
}
