"use client";

import Link from "next/link";
import {
  ArrowRight,
  Crosshair,
  GitCompareArrows,
  Plane,
  Scale,
  SlidersHorizontal,
} from "lucide-react";
import { AviationHoverCard } from "@/components/common/aviation-hover-card";
import { FieldHelpTooltip } from "@/components/common/field-help-tooltip";
import { PageHeader } from "@/components/common/page-header";
import {
  StatusIndicator,
  type StatusVariant,
} from "@/components/common/status-indicator";
import { CgEnvelopeChart } from "@/components/envelope/cg-envelope-chart";
import { getNavIcon } from "@/components/layout/nav-icons";
import { useAircraftProfiles } from "@/components/providers/aircraft-profile-provider";
import { useLoadingState } from "@/components/providers/loading-state-provider";
import { useScenarios } from "@/components/providers/scenario-provider";
import {
  getCgEnvelopeBadge,
  getWeightLimitsBadge,
} from "@/components/scenarios/scenario-badges";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FICTIONAL_DEMO_BADGE_TEXT, IMPERIAL_UNITS } from "@/domain/aircraft";
import { useUnitFormatters } from "@/hooks/use-unit-formatters";
import type { AviationGlossaryKey } from "@/lib/aviation-glossary";
import { NAV_ITEMS } from "@/lib/navigation";

export function DashboardOverview() {
  const { selectedProfile } = useAircraftProfiles();
  const {
    activeItems,
    effectiveProfile,
    calculationResult,
    selectedEnvelopeId,
    evaluationResult,
    isBaselineModified,
  } = useLoadingState();
  const { scenariosForSelectedProfile, snapshotsById, loadScenarioIntoWorkbench } =
    useScenarios();
  const quickActionRoutes = NAV_ITEMS.filter((item) => item.href !== "/");

  const isDemo = selectedProfile?.dataClassification === "demonstration";
  const maxTakeoffWeight = selectedProfile?.weightLimits.maxTakeoffWeight;

  const isCalcValid = calculationResult?.status === "valid";
  const fmt = useUnitFormatters(
    effectiveProfile?.units ?? selectedProfile?.units ?? IMPERIAL_UNITS
  );
  const weightUnit = fmt.weightUnit;
  const armUnit = fmt.armUnit;
  const momentUnit = fmt.momentUnit;

  const activeEnvelope =
    effectiveProfile?.cgEnvelopes.find((e) => e.id === selectedEnvelopeId) ??
    effectiveProfile?.cgEnvelopes[0];

  const metrics: {
    id: string;
    label: string;
    glossaryKey: AviationGlossaryKey;
    value: string;
    unit: string;
    caption: string;
  }[] = [
    {
      id: "total-weight",
      label: "Total Loaded Weight",
      glossaryKey: "weight",
      value: isCalcValid
        ? fmt.formatWeight(calculationResult.totalWeight, { includeUnit: false })
        : "—",
      unit: weightUnit,
      caption: isCalcValid
        ? `Empty ${fmt.formatWeight(calculationResult.emptyWeight)} + Loads ${fmt.formatWeight(calculationResult.additionalWeight)}`
        : "Fix calculator inputs or configure profile",
    },
    {
      id: "total-moment",
      label: "Total Moment",
      glossaryKey: "moment",
      value: isCalcValid
        ? fmt.formatMoment(calculationResult.totalMoment, { includeUnit: false })
        : "—",
      unit: momentUnit,
      caption: isCalcValid
        ? `${activeItems.filter((i) => i.enabled).length} active loading item(s)`
        : "Moment = Weight × Arm",
    },
    {
      id: "calculated-cg",
      label: "Calculated CG",
      glossaryKey: "cg",
      value: isCalcValid
        ? fmt.formatCg(calculationResult.cg, { includeUnit: false })
        : "—",
      unit: `${armUnit} from datum`,
      caption: isCalcValid
        ? `ZFW CG: ${fmt.formatCg(calculationResult.zeroFuelCg)}`
        : "Total Moment ÷ Total Weight",
    },
    {
      id: "max-weight",
      label: "Configured Max Takeoff",
      glossaryKey: "maxTakeoffWeight",
      value:
        maxTakeoffWeight !== undefined
          ? fmt.formatWeight(maxTakeoffWeight, { includeUnit: false })
          : "—",
      unit: weightUnit,
      caption:
        maxTakeoffWeight !== undefined
          ? isDemo
            ? "Fictional demonstration limit (not operational)"
            : "Configured from profile limits"
          : "Not configured on active profile",
    },
  ];

  const weightLimitsState = evaluationResult?.weightLimitsState ?? "not_evaluated";
  const cgEnvelopeState = evaluationResult?.cgEnvelopeState ?? "not_evaluated";
  const weightReason = evaluationResult?.reasons.find(
    (r) => r.category === "weight_limit"
  )?.message;
  const envelopeReason = evaluationResult?.reasons.find(
    (r) => r.category === "cg_envelope"
  )?.message;

  const evaluationDimensions: {
    label: string;
    state: string;
    variant: StatusVariant;
    detail: string;
  }[] = [
    {
      label: "1. Calculation Engine",
      state: isCalcValid
        ? "Completed"
        : calculationResult
          ? "Invalid Input"
          : "No Profile",
      variant: isCalcValid ? "success" : calculationResult ? "danger" : "neutral",
      detail: isCalcValid
        ? `Derived live from src/domain/calculations/${isBaselineModified ? " (baseline simulation override active)" : ""}.`
        : (calculationResult?.issues[0]?.message ??
          "Select an aircraft profile to compute totals."),
    },
    {
      label: "2. Weight Limits",
      state:
        weightLimitsState === "within_limits"
          ? "Within Limits"
          : weightLimitsState === "exceeds_limits"
            ? "Exceeds Limits"
            : weightLimitsState === "unavailable"
              ? "Unavailable"
              : "Not Evaluated",
      variant:
        weightLimitsState === "within_limits"
          ? "success"
          : weightLimitsState === "exceeds_limits"
            ? "danger"
            : weightLimitsState === "unavailable"
              ? "caution"
              : "neutral",
      detail:
        weightReason ?? "Weight limits are evaluated independently of CG polygon.",
    },
    {
      label: "3. CG Envelope",
      state:
        cgEnvelopeState === "inside_envelope"
          ? "Inside Envelope"
          : cgEnvelopeState === "outside_envelope"
            ? "Outside Envelope"
            : cgEnvelopeState === "unavailable"
              ? "Unavailable"
              : "Not Evaluated",
      variant:
        cgEnvelopeState === "inside_envelope"
          ? "success"
          : cgEnvelopeState === "outside_envelope"
            ? "danger"
            : cgEnvelopeState === "unavailable"
              ? "caution"
              : "neutral",
      detail:
        envelopeReason ?? "Missing envelope definitions never report as compliant.",
    },
    {
      label: "4. Source Classification",
      state: selectedProfile
        ? isDemo
          ? "Fictional Demo"
          : selectedProfile.validationStatus === "source_referenced"
            ? "Source-Referenced"
            : "Incomplete Source"
        : "No Profile",
      variant: selectedProfile
        ? isDemo
          ? "demo"
          : selectedProfile.validationStatus === "source_referenced"
            ? "info"
            : "caution"
        : "caution",
      detail: selectedProfile
        ? isDemo
          ? FICTIONAL_DEMO_BADGE_TEXT
          : (selectedProfile.sourceReference?.documentTitle ??
            "No POH/AFM reference supplied.")
        : "Select or create an aircraft profile.",
    },
  ];

  const overallBadge: { label: string; variant: StatusVariant } = !isCalcValid
    ? { label: "Check Inputs", variant: "danger" }
    : weightLimitsState === "exceeds_limits" || cgEnvelopeState === "outside_envelope"
      ? { label: "Limit Exceeded", variant: "danger" }
      : weightLimitsState === "unavailable" || cgEnvelopeState === "unavailable"
        ? { label: "Partial Data", variant: "caution" }
        : { label: "Within Configured Limits", variant: "success" };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Operations & Balance Dashboard"
        description="Interactive workspace for exploring how passengers, baggage, cargo, and fuel shift aircraft weight, moment, and center of gravity."
        status={{ label: "Educational Simulator Live", variant: "info" }}
        actions={
          <>
            <Button asChild variant="outline" className="min-h-11 sm:min-h-9">
              <Link href="/envelope">Inspect CG Envelope</Link>
            </Button>
            <Button asChild className="min-h-11 sm:min-h-9">
              <Link href="/calculator">
                Open Calculator
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </Button>
          </>
        }
      />

      {/* Selected Profile Strip */}
      <Card className="border-border bg-card shadow-xs">
        <CardContent className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3 sm:items-center">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Plane aria-hidden="true" className="size-5" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-semibold text-foreground sm:text-base">
                  {selectedProfile?.name ?? "No Aircraft Profile Selected"}
                </h2>
                {selectedProfile ? (
                  isDemo ? (
                    <StatusIndicator variant="demo" label={FICTIONAL_DEMO_BADGE_TEXT} />
                  ) : selectedProfile.validationStatus === "source_referenced" ? (
                    <StatusIndicator variant="info" label="Source-Referenced" />
                  ) : (
                    <StatusIndicator variant="caution" label="Incomplete Source Data" />
                  )
                ) : (
                  <StatusIndicator variant="caution" label="No Profile" />
                )}
              </div>
              <p className="text-xs text-muted-foreground sm:text-sm">
                {selectedProfile ? (
                  <>
                    Variant:{" "}
                    <strong className="font-medium">
                      {selectedProfile.variantOrModel}
                    </strong>{" "}
                    &middot; {selectedProfile.stations.length} stations &middot;{" "}
                    {selectedProfile.cgEnvelopes.length} CG envelope(s) &middot; Native:{" "}
                    {selectedProfile.units.weight} / {selectedProfile.units.arm}
                    {fmt.isConverted ? (
                      <>
                        {" "}
                        (Viewing in {fmt.weightUnit} / {fmt.armUnit})
                      </>
                    ) : null}
                  </>
                ) : (
                  "Configure an aircraft profile to inspect stations and envelope limits."
                )}
              </p>
            </div>
          </div>
          <Button asChild variant="secondary" size="sm" className="min-h-11 sm:min-h-9">
            <Link href="/calculator">Adjust Loading</Link>
          </Button>
        </CardContent>
      </Card>

      {/* Live Summary Metrics derived strictly from calculateWeightAndBalance */}
      <section aria-labelledby="summary-metrics-heading" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2
            id="summary-metrics-heading"
            className="text-sm font-semibold tracking-wider text-muted-foreground uppercase"
          >
            Weight &amp; Balance Telemetry
          </h2>
          <span className="text-xs text-muted-foreground">
            Live values derived from src/domain/calculations/
          </span>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {metrics.map((metric) => (
            <Card key={metric.id} className="border-border bg-card shadow-xs">
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center justify-between gap-1 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  <AviationHoverCard glossaryKey={metric.glossaryKey}>
                    <span className="cursor-help underline decoration-dotted underline-offset-4">
                      {metric.label}
                    </span>
                  </AviationHoverCard>
                  <FieldHelpTooltip glossaryKey={metric.glossaryKey} />
                </CardDescription>
                <CardTitle className="flex items-baseline gap-2 pt-1 font-mono text-2xl font-semibold tracking-tight text-foreground tabular-nums">
                  <span>{metric.value}</span>
                  <span className="font-sans text-xs font-normal text-muted-foreground">
                    {metric.unit}
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground">{metric.caption}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Evaluation & Visualization Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="border-border bg-card shadow-xs lg:col-span-7">
          <CardHeader className="border-b border-border/60">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Crosshair aria-hidden="true" className="size-4 text-sky-700" />
                <CardTitle className="text-base font-semibold">
                  CG Envelope &amp; Loading Plot
                </CardTitle>
              </div>
              {cgEnvelopeState === "inside_envelope" ? (
                <StatusIndicator variant="success" label="Inside Envelope" />
              ) : cgEnvelopeState === "outside_envelope" ? (
                <StatusIndicator variant="danger" label="Outside Envelope" />
              ) : (
                <StatusIndicator variant="caution" label="Unavailable" />
              )}
            </div>
            <CardDescription>
              Polygonal CG boundary chart plotting aircraft weight against longitudinal
              center of gravity without extrapolating beyond supplied limits.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-5">
            {effectiveProfile ? (
              <CgEnvelopeChart
                profile={effectiveProfile}
                envelope={activeEnvelope}
                calculationResult={calculationResult}
                evaluationResult={evaluationResult}
                compact
              />
            ) : null}
            <div className="flex flex-wrap justify-end gap-2">
              <Button
                asChild
                variant="outline"
                size="sm"
                className="min-h-11 sm:min-h-9"
              >
                <Link href="/calculator">
                  <Scale aria-hidden="true" className="size-4" />
                  Open Calculator
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="sm"
                className="min-h-11 sm:min-h-9"
              >
                <Link href="/simulator">
                  <SlidersHorizontal aria-hidden="true" className="size-4" />
                  2D Simulator
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border bg-card shadow-xs lg:col-span-5">
          <CardHeader className="border-b border-border/60">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-base font-semibold">
                Four-State Evaluation Status
              </CardTitle>
              <StatusIndicator
                variant={overallBadge.variant}
                label={overallBadge.label}
              />
            </div>
            <CardDescription>
              Calculation completion and limit compliance are evaluated separately so
              missing operating data can never imply flight approval.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 pt-4">
            {evaluationDimensions.map((item) => (
              <div
                key={item.label}
                className="flex flex-col gap-1.5 rounded-lg border border-border/80 bg-muted/25 p-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-medium text-foreground">
                    {item.label}
                  </span>
                  <StatusIndicator variant={item.variant} label={item.state} />
                </div>
                <p className="text-xs text-muted-foreground">{item.detail}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Recent Scenarios & Quick Compare */}
      <Card className="border-border bg-card shadow-xs">
        <CardHeader className="border-b border-border/60">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base font-semibold">
                Recent Loading Scenarios
              </CardTitle>
              <CardDescription>
                Saved and preset loading cases for{" "}
                {selectedProfile?.name ?? "selected aircraft"} ready for comparison or
                one-click activation.
              </CardDescription>
            </div>
            <Button asChild variant="outline" size="sm" className="min-h-11 sm:min-h-9">
              <Link href="/scenarios">
                <GitCompareArrows aria-hidden="true" className="size-4" />
                Compare Scenarios
              </Link>
            </Button>
          </div>
        </CardHeader>
        <CardContent className="pt-4">
          {scenariosForSelectedProfile.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No scenarios created for this aircraft profile yet. Capture or create one
              in{" "}
              <Link href="/scenarios" className="text-sky-700 underline">
                Scenarios
              </Link>
              .
            </p>
          ) : (
            <div className="grid gap-3 md:grid-cols-3">
              {scenariosForSelectedProfile.slice(0, 3).map((scenario) => {
                const snap = snapshotsById[scenario.id];
                const calc = snap?.calculation;
                const evalRes = snap?.evaluation;
                const weightBadge = getWeightLimitsBadge(evalRes?.weightLimitsState);
                const envBadge = getCgEnvelopeBadge(evalRes?.cgEnvelopeState);

                return (
                  <div
                    key={scenario.id}
                    className="flex flex-col justify-between gap-3 rounded-lg border border-border bg-muted/20 p-3.5"
                  >
                    <div className="space-y-1.5">
                      <p className="text-sm font-semibold text-foreground">
                        {scenario.name}
                      </p>
                      <p className="font-mono text-xs text-muted-foreground tabular-nums">
                        {calc?.status === "valid"
                          ? `${fmt.formatWeight(calc.totalWeight)} · CG ${fmt.formatCg(calc.cg)}`
                          : "Evaluation incomplete"}
                      </p>
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        <StatusIndicator
                          variant={weightBadge.variant}
                          label={weightBadge.label}
                        />
                        <StatusIndicator
                          variant={envBadge.variant}
                          label={envBadge.label}
                        />
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => loadScenarioIntoWorkbench(scenario.id)}
                      className="min-h-10 w-full sm:min-h-8"
                    >
                      Load into Workbench
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Quick Actions & Roadmap Directory */}
      <section aria-labelledby="workspace-modules-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            id="workspace-modules-heading"
            className="text-sm font-semibold tracking-wider text-muted-foreground uppercase"
          >
            Simulator Modules &amp; Quick Navigation
          </h2>
          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <GitCompareArrows aria-hidden="true" className="size-3.5" />
            Incremental Checkpoint Architecture
          </span>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {quickActionRoutes.map((route) => {
            const Icon = getNavIcon(route.id);
            return (
              <Link
                key={route.id}
                href={route.href}
                className="group flex flex-col justify-between rounded-xl border border-border bg-card p-4 shadow-xs transition-colors hover:border-sky-400/70 hover:bg-sky-50/30 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex size-8 items-center justify-center rounded-lg bg-primary/8 text-primary group-hover:bg-sky-100 group-hover:text-sky-800">
                      <Icon aria-hidden="true" className="size-4" />
                    </span>
                    <span className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                      {route.phase}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-foreground">
                    {route.label}
                  </h3>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {route.description}
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-sky-800 group-hover:text-sky-700">
                  Open view
                  <ArrowRight aria-hidden="true" className="size-3.5" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
