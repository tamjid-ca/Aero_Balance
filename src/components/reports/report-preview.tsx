"use client";

import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  FlaskConical,
  ShieldAlert,
} from "lucide-react";
import { FieldHelpTooltip } from "@/components/common/field-help-tooltip";
import { StatusIndicator } from "@/components/common/status-indicator";
import { CgEnvelopeChart } from "@/components/envelope/cg-envelope-chart";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { AircraftProfile } from "@/domain/aircraft";
import type { WeightAndBalanceResult } from "@/domain/calculations";
import type { LoadingEvaluationResult } from "@/domain/envelope";
import type { ReportDocumentModel } from "@/reports";

interface ReportPreviewProps {
  model: ReportDocumentModel;
  profile: AircraftProfile;
  calculationResult: WeightAndBalanceResult;
  evaluationResult: LoadingEvaluationResult;
  selectedEnvelopeId?: string;
}

export function ReportPreview({
  model,
  profile,
  calculationResult,
  evaluationResult,
  selectedEnvelopeId,
}: ReportPreviewProps) {
  const activeEnvelope =
    profile.cgEnvelopes.find((e) => e.id === selectedEnvelopeId) ??
    profile.cgEnvelopes[0];

  const weightVariant =
    evaluationResult.weightLimitsState === "within_limits"
      ? "success"
      : evaluationResult.weightLimitsState === "exceeds_limits"
        ? "danger"
        : "caution";

  const envelopeVariant =
    evaluationResult.cgEnvelopeState === "inside_envelope"
      ? "success"
      : evaluationResult.cgEnvelopeState === "outside_envelope"
        ? "danger"
        : "caution";

  return (
    <article
      data-testid="report-preview-sheet"
      aria-label="Printable Educational Weight and Balance Report Preview"
      className="overflow-hidden rounded-xl border border-border bg-card shadow-sm print:border-0 print:shadow-none"
    >
      {/* Navy Document Header */}
      <div className="bg-[#0b1930] px-6 py-5 text-white">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <FileText aria-hidden="true" className="size-5 text-sky-300" />
              <span className="text-lg font-bold tracking-tight">AeroBalance</span>
            </div>
            <p className="text-xs text-sky-200">{model.reportTitle}</p>
            <p className="font-mono text-[11px] text-slate-300">
              Generated: {model.generatedAtDisplay}
            </p>
          </div>
          <div className="space-y-1 sm:text-right">
            <p className="text-sm font-semibold text-white">
              {model.configurationName}
            </p>
            <StatusIndicator
              variant={model.aircraft.isDemo ? "demo" : "info"}
              label={model.aircraft.classificationBadge}
            />
          </div>
        </div>
      </div>

      <div className="space-y-6 p-6">
        {/* Mandatory Educational / Demo Warning */}
        <Alert
          role="note"
          className={
            model.aircraft.isDemo
              ? "border-cyan-400/80 bg-cyan-50/90 text-cyan-950"
              : "border-amber-300 bg-amber-50 text-amber-950"
          }
        >
          {model.aircraft.isDemo ? (
            <FlaskConical aria-hidden="true" className="size-4 text-cyan-800" />
          ) : (
            <ShieldAlert aria-hidden="true" className="size-4 text-amber-800" />
          )}
          <AlertTitle className="font-semibold">
            {model.educationalDisclaimers.bannerTitle}
          </AlertTitle>
          <AlertDescription>{model.educationalDisclaimers.bannerBody}</AlertDescription>
        </Alert>

        {model.configurationDescription ? (
          <p className="rounded-lg border border-border/70 bg-muted/25 px-4 py-2.5 text-xs text-muted-foreground">
            <strong className="text-foreground">Configuration Notes:</strong>{" "}
            {model.configurationDescription}
          </p>
        ) : null}

        {/* Aircraft & Traceable Source Metadata */}
        <div className="grid gap-4 rounded-lg border border-border bg-muted/20 p-4 md:grid-cols-2">
          <div className="space-y-1.5 text-xs">
            <h3 className="text-sm font-semibold text-foreground">
              {model.aircraft.name}
            </h3>
            <p className="text-muted-foreground">
              {model.aircraft.variantOrModel} &middot; {model.aircraft.categoryLabel}{" "}
              &middot; Rev: {model.aircraft.dataRevision}
            </p>
            <p className="leading-relaxed text-foreground">
              <strong>Datum:</strong> {model.aircraft.datumDescription}
            </p>
          </div>

          <div className="space-y-1.5 text-xs">
            <h4 className="font-semibold text-foreground">
              Empty Baseline &amp; Documentation Traceability
            </h4>
            <p className="font-mono text-foreground tabular-nums">
              Empty Weight: {model.baseline.emptyWeightFormatted} &middot; Empty Arm:{" "}
              {model.baseline.emptyArmFormatted} &middot; Empty Moment:{" "}
              {model.baseline.emptyMomentFormatted}
            </p>
            {model.aircraft.sourceReference ? (
              <p className="leading-relaxed text-muted-foreground">
                <strong>Source:</strong> {model.aircraft.sourceReference.documentTitle}{" "}
                ({model.aircraft.sourceReference.issuingAuthority},{" "}
                {model.aircraft.sourceReference.revisionOrDate},{" "}
                {model.aircraft.sourceReference.pageOrSection})
              </p>
            ) : (
              <p className="leading-relaxed text-muted-foreground">
                {model.aircraft.isDemo
                  ? "Synthetic educational dataset — not derived from real aircraft manuals."
                  : "No POH/AFM SourceReference recorded."}
              </p>
            )}
          </div>
        </div>

        {/* Summary KPI Grid */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-border bg-card p-3.5">
            <span className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground uppercase">
              Total Loaded Weight <FieldHelpTooltip glossaryKey="weight" />
            </span>
            <span
              data-testid="report-total-weight"
              className="font-mono text-xl font-bold text-foreground tabular-nums"
            >
              {model.totals.totalWeightFormatted}
            </span>
          </div>
          <div className="rounded-lg border border-border bg-card p-3.5">
            <span className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground uppercase">
              Total Moment <FieldHelpTooltip glossaryKey="moment" />
            </span>
            <span
              data-testid="report-total-moment"
              className="font-mono text-xl font-bold text-foreground tabular-nums"
            >
              {model.totals.totalMomentFormatted}
            </span>
          </div>
          <div className="rounded-lg border border-border bg-card p-3.5">
            <span className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground uppercase">
              Calculated CG <FieldHelpTooltip glossaryKey="cg" />
            </span>
            <span
              data-testid="report-cg"
              className="font-mono text-xl font-bold text-sky-700 tabular-nums"
            >
              {model.totals.cgFormatted}
            </span>
          </div>
          <div className="rounded-lg border border-border bg-card p-3.5">
            <span className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground uppercase">
              Zero-Fuel Weight / CG <FieldHelpTooltip glossaryKey="zeroFuelWeight" />
            </span>
            <span className="font-mono text-base font-semibold text-foreground tabular-nums">
              {model.totals.zeroFuelWeightFormatted} @{" "}
              {model.totals.zeroFuelCgFormatted}
            </span>
          </div>
        </div>

        {/* Itemized Loading Table */}
        <div className="space-y-2">
          <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            Itemized Loading &amp; Moment Schedule
          </h3>
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-border bg-muted/45 text-foreground">
                  <th className="px-3 py-2.5 font-semibold">Item</th>
                  <th className="px-3 py-2.5 font-semibold">Category</th>
                  <th className="px-3 py-2.5 font-semibold">Station</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Arm</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Weight</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Moment</th>
                  <th className="px-3 py-2.5 font-semibold">State</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {model.loadingRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-3 py-4 text-center text-muted-foreground"
                    >
                      No additional loading items configured (Basic Empty Weight only).
                    </td>
                  </tr>
                ) : (
                  model.loadingRows.map((row) => (
                    <tr key={row.id}>
                      <td className="px-3 py-2 font-medium text-foreground">
                        {row.label}
                      </td>
                      <td className="px-3 py-2 text-muted-foreground">
                        {row.categoryLabel}
                      </td>
                      <td className="px-3 py-2 text-muted-foreground">
                        {row.stationLabel}
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">
                        {row.armFormatted}
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">
                        {row.weightFormatted}
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">
                        {row.momentFormatted}
                      </td>
                      <td className="px-3 py-2">
                        {row.enabled ? "Included" : "Excluded"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-border bg-muted/40 font-semibold text-foreground">
                  <td colSpan={3} className="px-3 py-2.5">
                    TOTAL LOADED AIRCRAFT ({model.totals.activeItemCount} active
                    item(s))
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                    {model.totals.cgFormatted}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                    {model.totals.totalWeightFormatted}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                    {model.totals.totalMomentFormatted}
                  </td>
                  <td className="px-3 py-2.5 text-xs">
                    {model.totals.isCalcValid ? "Valid" : "Invalid"}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        {/* CG Envelope Chart & Independent Four-State Validation */}
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="border-border bg-card shadow-none lg:col-span-6">
            <CardHeader className="pb-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-sm font-semibold">
                  {model.envelopePlot.envelopeName ?? "CG Envelope Boundary"}
                </CardTitle>
                <StatusIndicator
                  variant={envelopeVariant}
                  label={model.evaluationSummary.cgEnvelopeStatusLabel}
                />
              </div>
              <CardDescription>{model.envelopePlot.boundsText}</CardDescription>
            </CardHeader>
            <CardContent className="pt-2">
              <CgEnvelopeChart
                profile={profile}
                envelope={activeEnvelope}
                calculationResult={calculationResult}
                evaluationResult={evaluationResult}
                showZeroFuelPoint
                compact
              />
            </CardContent>
          </Card>

          <Card className="border-border bg-card shadow-none lg:col-span-6">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">
                Independent Four-State Validation &amp; Weight Checks
              </CardTitle>
              <CardDescription>
                Calculation accuracy is reported separately from configured limits and
                source documentation status.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 pt-2">
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="rounded-md border border-border/80 bg-muted/20 p-2.5 text-xs">
                  <span className="block text-[10px] font-medium text-muted-foreground uppercase">
                    1. Calculation
                  </span>
                  <span className="font-semibold text-foreground">
                    {model.evaluationSummary.calculationStatusLabel}
                  </span>
                </div>
                <div className="rounded-md border border-border/80 bg-muted/20 p-2.5 text-xs">
                  <span className="block text-[10px] font-medium text-muted-foreground uppercase">
                    2. Weight Limits
                  </span>
                  <StatusIndicator
                    variant={weightVariant}
                    label={model.evaluationSummary.weightLimitsStatusLabel}
                    className="mt-1"
                  />
                </div>
                <div className="rounded-md border border-border/80 bg-muted/20 p-2.5 text-xs">
                  <span className="block text-[10px] font-medium text-muted-foreground uppercase">
                    3. CG Envelope
                  </span>
                  <StatusIndicator
                    variant={envelopeVariant}
                    label={model.evaluationSummary.cgEnvelopeStatusLabel}
                    className="mt-1"
                  />
                </div>
                <div className="rounded-md border border-border/80 bg-muted/20 p-2.5 text-xs">
                  <span className="block text-[10px] font-medium text-muted-foreground uppercase">
                    4. Source Status
                  </span>
                  <span className="font-semibold text-foreground">
                    {model.evaluationSummary.sourceDataStatusLabel}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5 text-xs">
                {model.evaluationSummary.reasons.map((r, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2 rounded-md border border-border/60 bg-muted/15 px-2.5 py-1.5"
                  >
                    {r.severity === "success" ? (
                      <CheckCircle2
                        aria-hidden="true"
                        className="mt-0.5 size-3.5 shrink-0 text-emerald-700"
                      />
                    ) : (
                      <AlertTriangle
                        aria-hidden="true"
                        className="mt-0.5 size-3.5 shrink-0 text-amber-700"
                      />
                    )}
                    <span>{r.message}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Report Footer */}
        <footer className="border-t border-border pt-3 text-center text-[11px] text-muted-foreground">
          {model.educationalDisclaimers.footerLine}
        </footer>
      </div>
    </article>
  );
}
