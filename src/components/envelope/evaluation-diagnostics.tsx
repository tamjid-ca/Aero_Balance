"use client";

import { AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react";
import { FieldHelpTooltip } from "@/components/common/field-help-tooltip";
import {
  StatusIndicator,
  type StatusVariant,
} from "@/components/common/status-indicator";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FICTIONAL_DEMO_BADGE_TEXT, type AircraftProfile } from "@/domain/aircraft";
import type { LoadingEvaluationResult } from "@/domain/envelope";
import { useUnitFormatters } from "@/hooks/use-unit-formatters";

interface EvaluationDiagnosticsProps {
  profile: AircraftProfile;
  evaluation: LoadingEvaluationResult;
  compact?: boolean;
}

function mapCalcStateBadge(state: LoadingEvaluationResult["calculationState"]): {
  label: string;
  variant: StatusVariant;
} {
  if (state === "completed") {
    return { label: "Completed", variant: "success" };
  }
  if (state === "invalid_total_weight") {
    return { label: "Invalid Total Weight", variant: "danger" };
  }
  if (state === "unit_mismatch") {
    return { label: "Unit Mismatch", variant: "danger" };
  }
  return { label: "Invalid Input", variant: "danger" };
}

function mapWeightLimitsBadge(state: LoadingEvaluationResult["weightLimitsState"]): {
  label: string;
  variant: StatusVariant;
} {
  switch (state) {
    case "within_limits":
      return { label: "Within Limits", variant: "success" };
    case "exceeds_limits":
      return { label: "Exceeds Limits", variant: "danger" };
    case "unavailable":
      return { label: "Unavailable", variant: "caution" };
    case "not_evaluated":
      return { label: "Not Evaluated", variant: "neutral" };
  }
}

function mapEnvelopeBadge(state: LoadingEvaluationResult["cgEnvelopeState"]): {
  label: string;
  variant: StatusVariant;
} {
  switch (state) {
    case "inside_envelope":
      return { label: "Inside Envelope", variant: "success" };
    case "outside_envelope":
      return { label: "Outside Envelope", variant: "danger" };
    case "unavailable":
      return { label: "Unavailable", variant: "caution" };
    case "not_evaluated":
      return { label: "Not Evaluated", variant: "neutral" };
  }
}

function mapSourceBadge(state: LoadingEvaluationResult["sourceDataState"]): {
  label: string;
  variant: StatusVariant;
} {
  switch (state) {
    case "demonstration_synthetic":
      return { label: "Fictional Demo", variant: "demo" };
    case "source_referenced":
      return { label: "Source-Referenced", variant: "info" };
    case "incomplete_source_data":
      return { label: "Incomplete Source", variant: "caution" };
  }
}

function ReasonIcon({
  severity,
}: {
  severity: LoadingEvaluationResult["reasons"][number]["severity"];
}) {
  switch (severity) {
    case "success":
      return (
        <CheckCircle2
          aria-hidden="true"
          className="mt-0.5 size-4 shrink-0 text-emerald-700"
        />
      );
    case "danger":
      return (
        <XCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-rose-700" />
      );
    case "caution":
      return (
        <AlertTriangle
          aria-hidden="true"
          className="mt-0.5 size-4 shrink-0 text-amber-700"
        />
      );
    case "info":
      return (
        <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-sky-700" />
      );
  }
}

export function EvaluationDiagnostics({
  profile,
  evaluation,
  compact = false,
}: EvaluationDiagnosticsProps) {
  const fmt = useUnitFormatters(profile.units);
  const calcBadge = mapCalcStateBadge(evaluation.calculationState);
  const weightBadge = mapWeightLimitsBadge(evaluation.weightLimitsState);
  const envBadge = mapEnvelopeBadge(evaluation.cgEnvelopeState);
  const srcBadge = mapSourceBadge(evaluation.sourceDataState);

  const configuredChecks = evaluation.weightChecks.filter(
    (check) => check.status !== "not_configured"
  );

  return (
    <div className="space-y-4">
      {/* Four Separate Evaluation States */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-lg border border-border bg-card p-3.5 shadow-xs">
          <span className="block text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
            1. Calculation
          </span>
          <div className="mt-2">
            <StatusIndicator variant={calcBadge.variant} label={calcBadge.label} />
          </div>
        </div>
        <div className="rounded-lg border border-border bg-card p-3.5 shadow-xs">
          <span className="block text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
            2. Weight Limits
          </span>
          <div className="mt-2">
            <StatusIndicator variant={weightBadge.variant} label={weightBadge.label} />
          </div>
        </div>
        <div className="rounded-lg border border-border bg-card p-3.5 shadow-xs">
          <span className="block text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
            3. CG Envelope
          </span>
          <div className="mt-2">
            <StatusIndicator variant={envBadge.variant} label={envBadge.label} />
          </div>
        </div>
        <div className="rounded-lg border border-border bg-card p-3.5 shadow-xs">
          <span className="block text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
            4. Source Data
          </span>
          <div className="mt-2">
            <StatusIndicator variant={srcBadge.variant} label={srcBadge.label} />
          </div>
        </div>
      </div>

      {/* Diagnostic Messages */}
      <Card className="border-border bg-card shadow-xs">
        <CardHeader className="border-b border-border/60 pb-3">
          <CardTitle className="text-base font-semibold">
            Validation Diagnostics &amp; Reasons
          </CardTitle>
          <CardDescription>
            {evaluation.sourceDataState === "demonstration_synthetic"
              ? FICTIONAL_DEMO_BADGE_TEXT
              : "Independent mathematical, weight-limit, CG-envelope, and source-data checks."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2.5 pt-4">
          {evaluation.reasons.map((reason, index) => (
            <div
              key={`${reason.category}-${index}`}
              className="flex items-start gap-2.5 rounded-lg border border-border/70 bg-muted/20 px-3 py-2 text-xs leading-relaxed text-foreground sm:text-sm"
            >
              <ReasonIcon severity={reason.severity} />
              <span>{reason.message}</span>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Weight Limits Breakdown Table (hidden in compact calculator mode if no configured checks) */}
      {!compact && configuredChecks.length > 0 ? (
        <Card className="border-border bg-card shadow-xs">
          <CardHeader className="border-b border-border/60 pb-3">
            <CardTitle className="text-base font-semibold">
              Aircraft Weight Limit Checks ({fmt.weightUnit})
            </CardTitle>
            <CardDescription>
              Evaluated independently of polygonal CG containment.
            </CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto pt-4">
            <table className="w-full min-w-[520px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                  <th className="py-2 pr-4">Limit</th>
                  <th className="py-2 pr-4">Current ({fmt.weightUnit})</th>
                  <th className="py-2 pr-4">Configured Max</th>
                  <th className="py-2 pr-4">Margin</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {configuredChecks.map((check) => (
                  <tr key={check.id}>
                    <td className="py-2.5 pr-4 font-medium text-foreground">
                      <span className="inline-flex items-center gap-1">
                        {check.label}
                        <FieldHelpTooltip glossaryKey="maxTakeoffWeight" />
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 font-mono tabular-nums">
                      {fmt.formatWeight(check.actualWeight, { includeUnit: false })}
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-muted-foreground tabular-nums">
                      {fmt.formatWeight(check.maxWeight, { includeUnit: false })}
                    </td>
                    <td className="py-2.5 pr-4 font-mono tabular-nums">
                      {check.margin !== null
                        ? fmt.formatWeightDelta(check.margin, { includeUnit: false })
                        : "—"}
                    </td>
                    <td className="py-2.5">
                      {check.status === "within" ? (
                        <StatusIndicator variant="success" label="Within Limit" />
                      ) : check.status === "exceeded" ? (
                        <StatusIndicator variant="danger" label="Exceeded" />
                      ) : (
                        <StatusIndicator variant="neutral" label="Not Evaluated" />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
