"use client";

import { BookMarked, Copy, Edit3, FlaskConical, Scale, Trash2 } from "lucide-react";
import { FieldHelpTooltip } from "@/components/common/field-help-tooltip";
import { StatusIndicator } from "@/components/common/status-indicator";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  AIRCRAFT_CATEGORY_LABELS,
  FICTIONAL_DEMO_BADGE_TEXT,
  STATION_CATEGORY_LABELS,
  type AircraftProfile,
} from "@/domain/aircraft";
import { useUnitFormatters } from "@/hooks/use-unit-formatters";

interface ProfileDetailViewProps {
  profile: AircraftProfile;
  canDelete: boolean;
  onEdit: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

export function ProfileDetailView({
  profile,
  canDelete,
  onEdit,
  onDuplicate,
  onDelete,
}: ProfileDetailViewProps) {
  const isDemo = profile.dataClassification === "demonstration";
  const fmt = useUnitFormatters(profile.units);

  return (
    <div className="space-y-5">
      {isDemo ? (
        <Alert role="note" className="border-cyan-400/80 bg-cyan-50/90 text-cyan-950">
          <FlaskConical aria-hidden="true" className="size-4 text-cyan-800" />
          <AlertTitle className="font-semibold text-cyan-950">
            {FICTIONAL_DEMO_BADGE_TEXT}
          </AlertTitle>
          <AlertDescription className="text-cyan-900">
            {profile.demoNotice ??
              "This profile contains fictional synthetic numbers for classroom weight-and-balance exploration only."}
          </AlertDescription>
        </Alert>
      ) : null}

      <Card className="border-border bg-card shadow-xs">
        <CardHeader className="border-b border-border/60">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle className="text-xl font-semibold text-foreground">
                  {profile.name}
                </CardTitle>
                {isDemo ? (
                  <StatusIndicator variant="demo" label="Fictional Demo" />
                ) : profile.validationStatus === "source_referenced" ? (
                  <StatusIndicator variant="info" label="Source-Referenced" />
                ) : (
                  <StatusIndicator variant="caution" label="Incomplete Source Data" />
                )}
              </div>
              <CardDescription>
                {profile.variantOrModel} &middot;{" "}
                {AIRCRAFT_CATEGORY_LABELS[profile.category]} &middot; Revision:{" "}
                {profile.dataRevision}
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onEdit}
                className="min-h-11 sm:min-h-9"
              >
                <Edit3 aria-hidden="true" className="size-4" />
                Edit Profile
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onDuplicate}
                className="min-h-11 sm:min-h-9"
              >
                <Copy aria-hidden="true" className="size-4" />
                Duplicate
              </Button>
              {canDelete ? (
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={onDelete}
                  className="min-h-11 sm:min-h-9"
                >
                  <Trash2 aria-hidden="true" className="size-4" />
                  Delete
                </Button>
              ) : null}
            </div>
          </div>
        </CardHeader>
        <CardContent className="grid gap-6 pt-5 md:grid-cols-2">
          <div className="space-y-3">
            <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              Baseline Aircraft &amp; Datum
            </h3>
            <dl className="grid grid-cols-2 gap-3 rounded-lg border border-border/80 bg-muted/25 p-3.5 text-sm">
              <div>
                <dt className="flex items-center gap-1 text-xs text-muted-foreground">
                  Native / Display Units <FieldHelpTooltip glossaryKey="unitSystem" />
                </dt>
                <dd className="font-medium text-foreground">
                  {profile.units.weight} / {profile.units.arm}
                  {fmt.isConverted ? (
                    <span className="block text-xs text-sky-800">
                      Viewing in {fmt.weightUnit} / {fmt.armUnit}
                    </span>
                  ) : null}
                </dd>
              </div>
              <div>
                <dt className="flex items-center gap-1 text-xs text-muted-foreground">
                  Basic Empty Weight <FieldHelpTooltip glossaryKey="emptyWeight" />
                </dt>
                <dd className="font-mono font-semibold text-foreground tabular-nums">
                  {fmt.formatWeight(profile.emptyWeight)}
                </dd>
              </div>
              <div>
                <dt className="flex items-center gap-1 text-xs text-muted-foreground">
                  Authoritative Empty Input <FieldHelpTooltip glossaryKey="emptyArm" />
                </dt>
                <dd className="font-mono font-medium text-foreground tabular-nums">
                  {profile.emptyInputMode === "arm"
                    ? `Arm: ${fmt.formatArm(profile.emptyArm)}`
                    : `Moment: ${fmt.formatMoment(profile.emptyMoment)}`}
                </dd>
              </div>
              <div>
                <dt className="flex items-center gap-1 text-xs text-muted-foreground">
                  Datum Reference <FieldHelpTooltip glossaryKey="datum" />
                </dt>
                <dd className="text-xs leading-relaxed text-foreground">
                  {profile.datumDescription}
                </dd>
              </div>
            </dl>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              Configured Weight Limits ({fmt.weightUnit})
            </h3>
            <dl className="grid grid-cols-2 gap-3 rounded-lg border border-border/80 bg-muted/25 p-3.5 text-sm">
              <div>
                <dt className="text-xs text-muted-foreground">Max Ramp</dt>
                <dd className="font-mono font-medium tabular-nums">
                  {profile.weightLimits.maxRampWeight !== undefined
                    ? fmt.formatWeight(profile.weightLimits.maxRampWeight)
                    : "Not specified"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Max Takeoff</dt>
                <dd className="font-mono font-medium tabular-nums">
                  {profile.weightLimits.maxTakeoffWeight !== undefined
                    ? fmt.formatWeight(profile.weightLimits.maxTakeoffWeight)
                    : "Not specified"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Max Landing</dt>
                <dd className="font-mono font-medium tabular-nums">
                  {profile.weightLimits.maxLandingWeight !== undefined
                    ? fmt.formatWeight(profile.weightLimits.maxLandingWeight)
                    : "Not specified"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Max Zero Fuel</dt>
                <dd className="font-mono font-medium tabular-nums">
                  {profile.weightLimits.maxZeroFuelWeight !== undefined
                    ? fmt.formatWeight(profile.weightLimits.maxZeroFuelWeight)
                    : "Not specified"}
                </dd>
              </div>
            </dl>
          </div>
        </CardContent>
      </Card>

      {/* Source Traceability Card */}
      {profile.sourceReference ? (
        <Card className="border-border bg-card shadow-xs">
          <CardHeader className="border-b border-border/60">
            <div className="flex items-center gap-2">
              <BookMarked aria-hidden="true" className="size-4 text-sky-700" />
              <CardTitle className="text-base font-semibold">
                Documentation Source Reference
              </CardTitle>
            </div>
            <CardDescription>
              User-provided source metadata. AeroBalance does not certify document
              accuracy or regulatory airworthiness.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 pt-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <span className="block text-xs text-muted-foreground">
                Document Title
              </span>
              <span className="font-medium">
                {profile.sourceReference.documentTitle}
              </span>
            </div>
            <div>
              <span className="block text-xs text-muted-foreground">
                Issuing Authority
              </span>
              <span className="font-medium">
                {profile.sourceReference.issuingAuthority}
              </span>
            </div>
            <div>
              <span className="block text-xs text-muted-foreground">
                Revision / Date
              </span>
              <span className="font-medium">
                {profile.sourceReference.revisionOrDate}
              </span>
            </div>
            <div>
              <span className="block text-xs text-muted-foreground">
                Page / Section
              </span>
              <span className="font-medium">
                {profile.sourceReference.pageOrSection}
              </span>
            </div>
            <div>
              <span className="block text-xs text-muted-foreground">
                Model / Variant
              </span>
              <span className="font-medium">
                {profile.sourceReference.aircraftModelVariant}
              </span>
            </div>
            {profile.sourceReference.applicabilityNotes ? (
              <div>
                <span className="block text-xs text-muted-foreground">
                  Applicability Notes
                </span>
                <span className="text-xs leading-relaxed">
                  {profile.sourceReference.applicabilityNotes}
                </span>
              </div>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      {/* Stations Table */}
      <Card className="border-border bg-card shadow-xs">
        <CardHeader className="border-b border-border/60">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Scale aria-hidden="true" className="size-4 text-sky-700" />
              <CardTitle className="text-base font-semibold">
                Configured Loading Stations ({profile.stations.length})
              </CardTitle>
            </div>
          </div>
          <CardDescription>
            Negative arms indicate positions forward of the configured datum; positive
            arms are aft of datum.
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto pt-4">
          <table className="w-full min-w-[520px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                <th className="py-2 pr-4">Station</th>
                <th className="py-2 pr-4">Category</th>
                <th className="py-2 pr-4">Arm ({fmt.armUnit})</th>
                <th className="py-2 pr-4">Max Limit ({fmt.weightUnit})</th>
                <th className="py-2">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {profile.stations.map((station) => (
                <tr key={station.id}>
                  <td className="py-2.5 pr-4 font-medium text-foreground">
                    {station.name}
                    <span className="block font-mono text-[11px] font-normal text-muted-foreground">
                      {station.id}
                    </span>
                  </td>
                  <td className="py-2.5 pr-4 text-muted-foreground">
                    {STATION_CATEGORY_LABELS[station.category]}
                  </td>
                  <td className="py-2.5 pr-4 font-mono font-medium text-foreground tabular-nums">
                    {fmt.formatArm(station.arm, { includeUnit: false })}
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-muted-foreground tabular-nums">
                    {station.maxWeight !== undefined
                      ? fmt.formatWeight(station.maxWeight, { includeUnit: false })
                      : "Unspecified"}
                  </td>
                  <td className="py-2.5 text-xs text-muted-foreground">
                    {station.notes ?? "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* CG Envelopes */}
      <Card className="border-border bg-card shadow-xs">
        <CardHeader className="border-b border-border/60">
          <CardTitle className="text-base font-semibold">
            CG Envelope Polygons ({profile.cgEnvelopes.length})
          </CardTitle>
          <CardDescription>
            Ordered ({fmt.armUnit}, {fmt.weightUnit}) boundary coordinates. Evaluation
            never extrapolates beyond defined vertices.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 pt-4">
          {profile.cgEnvelopes.length === 0 ? (
            <div className="rounded-lg border border-dashed border-amber-300 bg-amber-50/70 p-4 text-sm text-amber-950">
              No CG envelope polygon is configured for this profile. Evaluation views
              will explicitly report{" "}
              <strong>Unavailable — Cannot Evaluate CG Envelope</strong>.
            </div>
          ) : (
            profile.cgEnvelopes.map((envelope) => (
              <div
                key={envelope.id}
                className="space-y-3 rounded-lg border border-border/80 bg-muted/20 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-semibold text-foreground">
                      {envelope.name}
                    </h4>
                    {envelope.applicableConditions ? (
                      <p className="text-xs text-muted-foreground">
                        {envelope.applicableConditions}
                      </p>
                    ) : null}
                  </div>
                  <StatusIndicator
                    variant={isDemo ? "demo" : "info"}
                    label={`${envelope.vertices.length} Vertices`}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5">
                  {envelope.vertices.map((vertex, index) => (
                    <div
                      key={`${envelope.id}-v-${index}`}
                      className="rounded-md border border-border bg-card px-2.5 py-2 font-mono text-xs tabular-nums"
                    >
                      <span className="block font-sans text-[10px] font-medium text-muted-foreground uppercase">
                        Vertex {index + 1}
                      </span>
                      <span>CG {fmt.formatCg(vertex.cg)}</span>
                      <span className="block text-muted-foreground">
                        Wt {fmt.formatWeight(vertex.weight)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
