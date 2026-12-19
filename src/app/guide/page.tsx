import type { Metadata } from "next";
import { BookOpen } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Help / Educational Guide",
};

const CORE_CONCEPTS = [
  {
    term: "Datum",
    definition:
      "A fixed vertical reference plane chosen by the aircraft manufacturer from which all longitudinal horizontal distances (arms) are measured.",
  },
  {
    term: "Arm (Station)",
    definition:
      "The horizontal distance in inches (MVP) from the datum to the center of gravity of a loading item. Distances aft of the datum are positive; distances forward of the datum are negative.",
  },
  {
    term: "Moment",
    definition:
      "The rotational force tendency about the datum, computed as Weight × Arm (expressed in lb-in for the MVP).",
  },
  {
    term: "Center of Gravity (CG)",
    definition:
      "The longitudinal balance point where total aircraft weight is concentrated, computed as Total Moment ÷ Total Weight.",
  },
  {
    term: "CG Envelope",
    definition:
      "A closed operating boundary plotting aircraft Weight against CG position. Forward and aft CG limits often vary with aircraft weight.",
  },
];

export default function GuidePage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Weight & Balance Educational Guide"
        description="Core aviation weight-and-balance formulas, terminology, and safety principles used across AeroBalance."
        status={{ label: "Educational Reference", variant: "info" }}
      />

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="border-border bg-card shadow-xs">
          <CardHeader className="border-b border-border/60">
            <div className="flex items-center gap-2">
              <BookOpen aria-hidden="true" className="size-4 text-sky-700" />
              <CardTitle className="text-base font-semibold">
                Fundamental Formulas
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 pt-4 font-mono text-xs sm:text-sm">
            <div className="rounded-lg border border-border/80 bg-muted/40 p-3">
              Moment = Weight &times; Arm
            </div>
            <div className="rounded-lg border border-border/80 bg-muted/40 p-3">
              Total Weight = Empty Weight + &Sigma;(Load Weights)
            </div>
            <div className="rounded-lg border border-border/80 bg-muted/40 p-3">
              Total Moment = Empty Moment + &Sigma;(Load Moments)
            </div>
            <div className="rounded-lg border border-border/80 bg-muted/40 p-3">
              CG = Total Moment &divide; Total Weight
            </div>
          </CardContent>
        </Card>

        <Card className="border-border bg-card shadow-xs">
          <CardHeader className="border-b border-border/60">
            <CardTitle className="text-base font-semibold">
              Source Data &amp; Compliance Rules
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-4 text-sm leading-relaxed text-muted-foreground">
            <p>
              A successful mathematical calculation shows where the CG sits, not whether
              an actual aircraft is legal or safe for flight.
            </p>
            <p>
              AeroBalance separates <strong>calculation completion</strong>,{" "}
              <strong>weight-limit evaluation</strong>,{" "}
              <strong>CG-envelope evaluation</strong>, and{" "}
              <strong>missing source data</strong> so incomplete configurations never
              report a false pass.
            </p>
            <p>
              Demonstration aircraft data bundled with AeroBalance are strictly
              fictional teaching profiles. Real aircraft limits must come from the
              current POH/AFM and official aircraft Weight &amp; Balance record.
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-border bg-card shadow-xs">
        <CardHeader className="border-b border-border/60">
          <CardTitle className="text-base font-semibold">Core Terminology</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 pt-4 sm:grid-cols-2 lg:grid-cols-3">
          {CORE_CONCEPTS.map((concept) => (
            <div
              key={concept.term}
              className="rounded-lg border border-border/80 bg-muted/25 p-4"
            >
              <h2 className="text-sm font-semibold text-foreground">{concept.term}</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                {concept.definition}
              </p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
