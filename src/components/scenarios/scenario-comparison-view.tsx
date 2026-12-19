"use client";

import { AlertTriangle, GitCompareArrows } from "lucide-react";
import { FieldHelpTooltip } from "@/components/common/field-help-tooltip";
import { StatusIndicator } from "@/components/common/status-indicator";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FICTIONAL_DEMO_BADGE_TEXT, type AircraftProfile } from "@/domain/aircraft";
import {
  formatArmInPreference,
  formatCgInPreference,
  formatMomentInPreference,
  formatSignedCgDeltaInPreference,
  formatSignedMomentDeltaInPreference,
  formatSignedWeightDeltaInPreference,
  formatWeightInPreference,
  type DisplayUnitPreference,
} from "@/domain/calculations";
import type { ScenarioComparisonResult } from "@/domain/scenarios";
import { useUnitFormatters } from "@/hooks/use-unit-formatters";
import { getCgEnvelopeBadge, getWeightLimitsBadge } from "./scenario-badges";

interface ScenarioComparisonViewProps {
  comparison: ScenarioComparisonResult | null;
  units: AircraftProfile["units"];
}

function formatCgDirection(
  cgDelta: number | null,
  sourceArmUnit: AircraftProfile["units"]["arm"],
  unitSystem: DisplayUnitPreference,
  cgDecimals: number
): string {
  if (cgDelta === null || !Number.isFinite(cgDelta)) {
    return "—";
  }
  const signed = formatSignedCgDeltaInPreference(
    cgDelta,
    sourceArmUnit,
    unitSystem,
    cgDecimals
  );
  if (Math.abs(cgDelta) < 0.005) {
    return `${signed} (No shift)`;
  }
  return cgDelta > 0 ? `${signed} (Aft)` : `${signed} (Fwd)`;
}

export function ScenarioComparisonView({
  comparison,
  units,
}: ScenarioComparisonViewProps) {
  const fmt = useUnitFormatters(units);
  if (!comparison || comparison.entries.length === 0) {
    return (
      <Card className="border-border bg-card shadow-xs">
        <CardContent className="py-10 text-center text-sm text-muted-foreground">
          Create or select scenarios above to inspect side-by-side comparisons.
        </CardContent>
      </Card>
    );
  }

  const entries = comparison.entries;
  const incompatibleEntries = entries.filter((e) => !e.compatible);
  const comparableStationRows =
    entries.find((e) => e.compatible && e.stationDeltas.length > 0)?.stationDeltas ??
    [];

  return (
    <Card
      data-testid="scenario-comparison-card"
      className="border-border bg-card shadow-xs"
    >
      <CardHeader className="border-b border-border/60">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg font-semibold">
              <GitCompareArrows aria-hidden="true" className="size-5 text-sky-700" />
              Side-by-Side Scenario Comparison
            </CardTitle>
            <CardDescription>
              Reference baseline:{" "}
              <strong className="text-foreground">
                {comparison.baseline.scenario.name}
              </strong>
              . All metrics and deltas derive directly from{" "}
              <code>calculateWeightAndBalance</code> and{" "}
              <code>evaluateWeightAndBalance</code>.
            </CardDescription>
          </div>
          <StatusIndicator
            variant={entries.length >= 2 ? "info" : "neutral"}
            label={
              entries.length >= 2
                ? `Comparing ${entries.length} Scenarios`
                : "Select 2+ Scenarios for Deltas"
            }
          />
        </div>
      </CardHeader>

      <CardContent className="space-y-6 pt-5">
        {incompatibleEntries.length > 0 ? (
          <Alert role="alert" className="border-amber-300 bg-amber-50 text-amber-950">
            <AlertTriangle aria-hidden="true" className="size-4 text-amber-800" />
            <AlertTitle className="font-semibold">
              Cross-Profile Comparison Guardrail Active
            </AlertTitle>
            <AlertDescription className="text-amber-900">
              {incompatibleEntries[0]?.incompatibilityReason} Incompatible scenarios
              show <strong>—</strong> for weight/CG deltas rather than mixing datums or
              units.
            </AlertDescription>
          </Alert>
        ) : null}

        {/* Summary Comparison Matrix */}
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full min-w-[640px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border bg-muted/45">
                <th scope="col" className="px-4 py-3 font-semibold text-foreground">
                  Metric / Evaluation
                </th>
                {entries.map((entry) => (
                  <th
                    key={entry.scenario.id}
                    scope="col"
                    data-testid={`compare-col-${entry.scenario.id}`}
                    className="min-w-44 border-l border-border/60 px-4 py-3 font-semibold text-foreground"
                  >
                    <div className="space-y-1">
                      <span className="block text-sm leading-snug">
                        {entry.scenario.name}
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {entry.isBaseline ? (
                          <StatusIndicator variant="info" label="Baseline" />
                        ) : entry.compatible ? (
                          <StatusIndicator variant="neutral" label="Compared" />
                        ) : (
                          <StatusIndicator
                            variant="caution"
                            label="Different Aircraft"
                          />
                        )}
                        {entry.snapshot.effectiveProfile?.dataClassification ===
                        "demonstration" ? (
                          <StatusIndicator variant="demo" label="Fictional Demo" />
                        ) : null}
                      </div>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {/* Total Weight */}
              <tr>
                <th scope="row" className="bg-muted/20 px-4 py-3 font-medium">
                  <span className="inline-flex items-center gap-1">
                    Total Loaded Weight <FieldHelpTooltip glossaryKey="weight" />
                  </span>
                </th>
                {entries.map((entry) => {
                  const calc = entry.snapshot.calculation;
                  const entryUnits = entry.snapshot.effectiveProfile?.units ?? units;
                  const valid = calc?.status === "valid";
                  return (
                    <td
                      key={entry.scenario.id}
                      className="border-l border-border/60 px-4 py-3 font-mono tabular-nums"
                    >
                      <span className="block text-sm font-semibold text-foreground">
                        {valid
                          ? formatWeightInPreference(
                              calc.totalWeight,
                              entryUnits.weight,
                              fmt.unitSystem,
                              fmt.weightDecimals
                            )
                          : "Invalid"}
                      </span>
                      {!entry.isBaseline ? (
                        <span className="mt-0.5 block text-[11px] text-muted-foreground">
                          Delta:{" "}
                          {entry.compatible
                            ? formatSignedWeightDeltaInPreference(
                                entry.weightDelta,
                                units.weight,
                                fmt.unitSystem,
                                fmt.weightDecimals
                              )
                            : "—"}
                        </span>
                      ) : null}
                    </td>
                  );
                })}
              </tr>

              {/* Total Moment */}
              <tr>
                <th scope="row" className="bg-muted/20 px-4 py-3 font-medium">
                  <span className="inline-flex items-center gap-1">
                    Total Moment <FieldHelpTooltip glossaryKey="moment" />
                  </span>
                </th>
                {entries.map((entry) => {
                  const calc = entry.snapshot.calculation;
                  const entryUnits = entry.snapshot.effectiveProfile?.units ?? units;
                  const valid = calc?.status === "valid";
                  return (
                    <td
                      key={entry.scenario.id}
                      className="border-l border-border/60 px-4 py-3 font-mono tabular-nums"
                    >
                      <span className="block text-sm font-semibold text-foreground">
                        {valid
                          ? formatMomentInPreference(
                              calc.totalMoment,
                              entryUnits.moment,
                              fmt.unitSystem,
                              fmt.momentDecimals
                            )
                          : "Invalid"}
                      </span>
                      {!entry.isBaseline ? (
                        <span className="mt-0.5 block text-[11px] text-muted-foreground">
                          Delta:{" "}
                          {entry.compatible
                            ? formatSignedMomentDeltaInPreference(
                                entry.momentDelta,
                                units.moment,
                                fmt.unitSystem,
                                fmt.momentDecimals
                              )
                            : "—"}
                        </span>
                      ) : null}
                    </td>
                  );
                })}
              </tr>

              {/* Calculated CG & Shift */}
              <tr>
                <th scope="row" className="bg-muted/20 px-4 py-3 font-medium">
                  <span className="inline-flex items-center gap-1">
                    Calculated CG &amp; Shift <FieldHelpTooltip glossaryKey="cg" />
                  </span>
                </th>
                {entries.map((entry) => {
                  const calc = entry.snapshot.calculation;
                  const entryUnits = entry.snapshot.effectiveProfile?.units ?? units;
                  const valid = calc?.status === "valid";
                  return (
                    <td
                      key={entry.scenario.id}
                      className="border-l border-border/60 px-4 py-3 font-mono tabular-nums"
                    >
                      <span className="block text-sm font-semibold text-sky-800">
                        {valid
                          ? formatCgInPreference(
                              calc.cg,
                              entryUnits.arm,
                              fmt.unitSystem,
                              fmt.cgDecimals
                            )
                          : "Unavailable"}
                      </span>
                      {!entry.isBaseline ? (
                        <span className="mt-0.5 block text-[11px] text-muted-foreground">
                          {entry.compatible
                            ? formatCgDirection(
                                entry.cgDelta,
                                units.arm,
                                fmt.unitSystem,
                                fmt.cgDecimals
                              )
                            : "—"}
                        </span>
                      ) : null}
                    </td>
                  );
                })}
              </tr>

              {/* Zero-Fuel Weight & CG */}
              <tr>
                <th scope="row" className="bg-muted/20 px-4 py-3 font-medium">
                  <span className="inline-flex items-center gap-1">
                    Zero-Fuel Weight / CG{" "}
                    <FieldHelpTooltip glossaryKey="zeroFuelWeight" />
                  </span>
                </th>
                {entries.map((entry) => {
                  const calc = entry.snapshot.calculation;
                  const entryUnits = entry.snapshot.effectiveProfile?.units ?? units;
                  const valid = calc?.status === "valid";
                  return (
                    <td
                      key={entry.scenario.id}
                      className="border-l border-border/60 px-4 py-3 font-mono tabular-nums"
                    >
                      <span className="block text-foreground">
                        {valid
                          ? `${formatWeightInPreference(calc.zeroFuelWeight, entryUnits.weight, fmt.unitSystem, fmt.weightDecimals)} @ ${formatCgInPreference(calc.zeroFuelCg, entryUnits.arm, fmt.unitSystem, fmt.cgDecimals)}`
                          : "—"}
                      </span>
                      {!entry.isBaseline ? (
                        <span className="mt-0.5 block text-[11px] text-muted-foreground">
                          ZFW Δ{" "}
                          {entry.compatible
                            ? `${formatSignedWeightDeltaInPreference(entry.zeroFuelWeightDelta, units.weight, fmt.unitSystem, fmt.weightDecimals)} · CG Δ ${formatSignedCgDeltaInPreference(entry.zeroFuelCgDelta, units.arm, fmt.unitSystem, fmt.cgDecimals)}`
                            : "—"}
                        </span>
                      ) : null}
                    </td>
                  );
                })}
              </tr>

              {/* Weight Limits Check */}
              <tr>
                <th scope="row" className="bg-muted/20 px-4 py-3 font-medium">
                  Weight Limits Check
                </th>
                {entries.map((entry) => {
                  const badge = getWeightLimitsBadge(
                    entry.snapshot.evaluation?.weightLimitsState
                  );
                  return (
                    <td
                      key={entry.scenario.id}
                      className="border-l border-border/60 px-4 py-3"
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <StatusIndicator variant={badge.variant} label={badge.label} />
                        {!entry.isBaseline && entry.statusDiff.weightLimitsChanged ? (
                          <StatusIndicator variant="caution" label="Status Differs" />
                        ) : null}
                      </div>
                    </td>
                  );
                })}
              </tr>

              {/* CG Envelope Check */}
              <tr>
                <th scope="row" className="bg-muted/20 px-4 py-3 font-medium">
                  CG Envelope Check
                </th>
                {entries.map((entry) => {
                  const badge = getCgEnvelopeBadge(
                    entry.snapshot.evaluation?.cgEnvelopeState
                  );
                  return (
                    <td
                      key={entry.scenario.id}
                      className="border-l border-border/60 px-4 py-3"
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <StatusIndicator variant={badge.variant} label={badge.label} />
                        {!entry.isBaseline && entry.statusDiff.cgEnvelopeChanged ? (
                          <StatusIndicator variant="caution" label="Status Differs" />
                        ) : null}
                      </div>
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>

        {/* Station Weight Differences Table */}
        {comparableStationRows.length > 0 ? (
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              Station-by-Station Weight Differences vs. Baseline
            </h3>
            <div className="overflow-x-auto rounded-lg border border-border">
              <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-border bg-muted/40">
                    <th scope="col" className="px-4 py-2.5 font-semibold">
                      Station (Arm)
                    </th>
                    {entries.map((entry) => (
                      <th
                        key={entry.scenario.id}
                        scope="col"
                        className="border-l border-border/60 px-4 py-2.5 font-semibold"
                      >
                        {entry.scenario.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {comparableStationRows.map((station) => (
                    <tr key={station.stationId}>
                      <th scope="row" className="bg-muted/15 px-4 py-2.5 font-medium">
                        <span className="block text-foreground">
                          {station.stationName}
                        </span>
                        <span className="font-mono text-[11px] text-muted-foreground">
                          Arm{" "}
                          {formatArmInPreference(
                            station.arm,
                            units.arm,
                            fmt.unitSystem,
                            fmt.cgDecimals
                          )}
                        </span>
                      </th>
                      {entries.map((entry) => {
                        if (!entry.compatible) {
                          return (
                            <td
                              key={entry.scenario.id}
                              className="border-l border-border/60 px-4 py-2.5 font-mono text-muted-foreground"
                            >
                              —
                            </td>
                          );
                        }
                        const match = entry.stationDeltas.find(
                          (sd) => sd.stationId === station.stationId
                        );
                        return (
                          <td
                            key={entry.scenario.id}
                            className="border-l border-border/60 px-4 py-2.5 font-mono tabular-nums"
                          >
                            <span className="font-semibold text-foreground">
                              {formatWeightInPreference(
                                match?.targetWeight,
                                units.weight,
                                fmt.unitSystem,
                                fmt.weightDecimals
                              )}
                            </span>
                            {!entry.isBaseline ? (
                              <span className="ml-2 text-[11px] text-muted-foreground">
                                (
                                {formatSignedWeightDeltaInPreference(
                                  match?.weightDelta,
                                  units.weight,
                                  fmt.unitSystem,
                                  fmt.weightDecimals
                                )}
                                )
                              </span>
                            ) : null}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}

        {comparison.baseline.effectiveProfile?.dataClassification ===
        "demonstration" ? (
          <p className="text-[11px] text-muted-foreground">
            {FICTIONAL_DEMO_BADGE_TEXT} — Comparison figures above illustrate synthetic
            training aerodynamics only.
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}
