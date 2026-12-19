"use client";

import * as React from "react";
import Link from "next/link";
import {
  Activity,
  FlaskConical,
  Plane,
  RotateCcw,
  Scale,
  Sparkles,
} from "lucide-react";
import { FieldHelpTooltip } from "@/components/common/field-help-tooltip";
import {
  StatusIndicator,
  type StatusVariant,
} from "@/components/common/status-indicator";
import { CgEnvelopeChart } from "@/components/envelope/cg-envelope-chart";
import { EvaluationDiagnostics } from "@/components/envelope/evaluation-diagnostics";
import { useAircraftProfiles } from "@/components/providers/aircraft-profile-provider";
import { useLoadingState } from "@/components/providers/loading-state-provider";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  FICTIONAL_DEMO_BADGE_TEXT,
  IMPERIAL_UNITS,
  type LoadingStation,
  type StationCategory,
} from "@/domain/aircraft";
import type { LoadingEvaluationResult } from "@/domain/envelope";
import { useUnitFormatters } from "@/hooks/use-unit-formatters";
import { AircraftDiagram2D } from "./aircraft-diagram-2d";
import { StationInspectorPanel } from "./station-inspector-panel";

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

export function SimulatorWorkspace() {
  const { profiles, selectedProfile, selectProfile } = useAircraftProfiles();
  const {
    activeItems,
    effectiveProfile,
    calculationResult,
    selectedEnvelopeId,
    evaluationResult,
    canLoadDemoSample,
    addItem,
    updateItem,
    removeItem,
    toggleItem,
    resetItemsToZero,
    resetAllToProfileDefaults,
    loadFictionalDemoExample,
  } = useLoadingState();

  const [selectedStationId, setSelectedStationId] = React.useState<string | null>(null);

  // Derive valid station selection during render without effect-driven state synchronization.
  const resolvedSelectedStationId = React.useMemo(() => {
    if (!effectiveProfile || effectiveProfile.stations.length === 0) {
      return null;
    }
    if (
      selectedStationId &&
      effectiveProfile.stations.some((station) => station.id === selectedStationId)
    ) {
      return selectedStationId;
    }
    return effectiveProfile.stations[0]?.id ?? null;
  }, [effectiveProfile, selectedStationId]);

  const fmt = useUnitFormatters(
    effectiveProfile?.units ?? selectedProfile?.units ?? IMPERIAL_UNITS
  );

  if (!selectedProfile || !effectiveProfile || !evaluationResult) {
    return (
      <Card className="border-border bg-card shadow-xs">
        <CardContent className="flex flex-col items-center justify-center gap-3 py-10 text-center">
          <Plane aria-hidden="true" className="size-8 text-muted-foreground" />
          <p className="text-base font-semibold">No Aircraft Profile Selected</p>
          <p className="max-w-md text-sm text-muted-foreground">
            Create or select an aircraft configuration before launching the 2D
            interactive loading simulator.
          </p>
          <Button asChild className="min-h-11 sm:min-h-9">
            <Link href="/aircraft">Open Aircraft Profiles</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const isDemo = selectedProfile.dataClassification === "demonstration";
  const selectedStation = effectiveProfile.stations.find(
    (station) => station.id === resolvedSelectedStationId
  );
  const activeEnvelope =
    effectiveProfile.cgEnvelopes.find((env) => env.id === selectedEnvelopeId) ??
    effectiveProfile.cgEnvelopes[0];

  const isCalcValid = calculationResult?.status === "valid";
  const weightBadge = mapWeightLimitsBadge(evaluationResult.weightLimitsState);
  const envelopeBadge = mapEnvelopeBadge(evaluationResult.cgEnvelopeState);

  const handleMoveItemToStation = (itemId: string, stationId: string) => {
    updateItem(itemId, {
      stationId,
      customArm: undefined,
    });
  };

  const handleDropNewItemOnStation = (
    template: { category: StationCategory; label: string; weight: number },
    stationId: string
  ) => {
    addItem({
      label: template.label,
      category: template.category,
      stationId,
      weight: template.weight,
      weightUnit: effectiveProfile.units.weight,
      armUnit: effectiveProfile.units.arm,
      enabled: true,
    });
  };

  const handleAddItemToStation = (station: LoadingStation) => {
    addItem({
      label: `${station.name} Load`,
      category: station.category,
      stationId: station.id,
      weight: 0,
      weightUnit: effectiveProfile.units.weight,
      armUnit: effectiveProfile.units.arm,
      enabled: true,
    });
  };

  return (
    <div className="space-y-6">
      {/* Aircraft Selector & Simulator Actions */}
      <Card className="border-border bg-card shadow-xs">
        <CardContent className="flex flex-col gap-4 py-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="w-full max-w-sm space-y-1.5">
            <Label htmlFor="sim-aircraft-select">Selected Aircraft Profile</Label>
            <Select value={selectedProfile.id} onValueChange={selectProfile}>
              <SelectTrigger id="sim-aircraft-select" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {profiles.map((profile) => (
                  <SelectItem key={profile.id} value={profile.id}>
                    {profile.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canLoadDemoSample ? (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={loadFictionalDemoExample}
                className="min-h-11 sm:min-h-9"
              >
                <Sparkles aria-hidden="true" className="size-4" />
                Load Demo Example
              </Button>
            ) : null}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={resetItemsToZero}
              className="min-h-11 sm:min-h-9"
            >
              <RotateCcw aria-hidden="true" className="size-4" />
              Zero Loads
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={resetAllToProfileDefaults}
              className="min-h-11 sm:min-h-9"
            >
              Reset All
            </Button>
            <Button asChild variant="outline" size="sm" className="min-h-11 sm:min-h-9">
              <Link href="/calculator">
                <Scale aria-hidden="true" className="size-4" />
                Table Calculator
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm" className="min-h-11 sm:min-h-9">
              <Link href="/envelope">
                <Activity aria-hidden="true" className="size-4" />
                Full Envelope
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      {isDemo ? (
        <Alert role="note" className="border-cyan-400/80 bg-cyan-50/90 text-cyan-950">
          <FlaskConical aria-hidden="true" className="size-4 text-cyan-800" />
          <AlertTitle className="font-semibold text-cyan-950">
            {FICTIONAL_DEMO_BADGE_TEXT}
          </AlertTitle>
          <AlertDescription className="text-cyan-900">
            Station arms, fuel tank positions, and envelope limits shown for{" "}
            <strong>{selectedProfile.name}</strong> are synthetic educational data and
            must never be used for operational flight release.
          </AlertDescription>
        </Alert>
      ) : null}

      {/* Synchronized Telemetry Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-border bg-card shadow-xs">
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between gap-1 text-xs font-medium uppercase">
              Total Loaded Weight
              <FieldHelpTooltip glossaryKey="weight" />
            </CardDescription>
            <CardTitle
              data-testid="sim-total-weight"
              className="font-mono text-2xl font-bold tabular-nums"
            >
              {isCalcValid
                ? fmt.formatWeight(calculationResult.totalWeight)
                : `— ${fmt.weightUnit}`}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 text-xs text-muted-foreground">
            {effectiveProfile.weightLimits.maxTakeoffWeight !== undefined
              ? `MTOW limit ${fmt.formatWeight(
                  effectiveProfile.weightLimits.maxTakeoffWeight
                )}`
              : "No MTOW limit configured"}
          </CardContent>
        </Card>

        <Card className="border-border bg-card shadow-xs">
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between gap-1 text-xs font-medium uppercase">
              Total Moment
              <FieldHelpTooltip glossaryKey="moment" />
            </CardDescription>
            <CardTitle
              data-testid="sim-total-moment"
              className="font-mono text-2xl font-bold tabular-nums"
            >
              {isCalcValid
                ? fmt.formatMoment(calculationResult.totalMoment)
                : `— ${fmt.momentUnit}`}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 text-xs text-muted-foreground">
            Empty moment{" "}
            {isCalcValid
              ? fmt.formatMoment(calculationResult.emptyMoment)
              : "unavailable"}
          </CardContent>
        </Card>

        <Card className="border-border bg-card shadow-xs">
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between gap-1 text-xs font-medium uppercase">
              Calculated CG
              <FieldHelpTooltip glossaryKey="cg" />
            </CardDescription>
            <CardTitle
              data-testid="sim-cg"
              className="font-mono text-2xl font-bold text-sky-700 tabular-nums"
            >
              {isCalcValid ? fmt.formatCg(calculationResult.cg) : `— ${fmt.armUnit}`}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 text-xs text-muted-foreground">
            Empty CG{" "}
            {isCalcValid ? fmt.formatArm(calculationResult.emptyArm) : "unavailable"}
          </CardContent>
        </Card>

        <Card className="border-border bg-card shadow-xs">
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between gap-1 text-xs font-medium uppercase">
              Separate Evaluations
              <FieldHelpTooltip glossaryKey="validationStatus" />
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2 pt-0">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-muted-foreground">Weight Limits</span>
              <StatusIndicator
                variant={weightBadge.variant}
                label={weightBadge.label}
              />
            </div>
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-muted-foreground">CG Envelope</span>
              <StatusIndicator
                variant={envelopeBadge.variant}
                label={envelopeBadge.label}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Interactive 2D Simulator + Station Inspector */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <Card className="border-border bg-card shadow-xs">
            <CardHeader className="border-b border-border/60">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base font-semibold">
                    2D Longitudinal Aircraft Layout
                  </CardTitle>
                  <CardDescription>{effectiveProfile.datumDescription}</CardDescription>
                </div>
                <StatusIndicator
                  variant={isDemo ? "demo" : "info"}
                  label={isDemo ? "Fictional 2D Layout" : "Configured Layout"}
                />
              </div>
            </CardHeader>
            <CardContent className="pt-5">
              <AircraftDiagram2D
                profile={effectiveProfile}
                items={activeItems}
                calculationResult={calculationResult}
                evaluationResult={evaluationResult}
                selectedStationId={resolvedSelectedStationId}
                onSelectStation={setSelectedStationId}
                onMoveItemToStation={handleMoveItemToStation}
                onDropNewItemOnStation={handleDropNewItemOnStation}
              />
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-4">
          <StationInspectorPanel
            profile={effectiveProfile}
            selectedStation={selectedStation}
            items={activeItems}
            calculationResult={calculationResult}
            onSelectStation={setSelectedStationId}
            onAddItemToStation={handleAddItemToStation}
            onUpdateItem={updateItem}
            onRemoveItem={removeItem}
            onToggleItem={toggleItem}
          />
        </div>
      </div>

      {/* Synchronized CG Envelope Plot & Four-State Diagnostics */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <Card className="border-border bg-card shadow-xs">
            <CardHeader className="border-b border-border/60">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base font-semibold">
                    {activeEnvelope?.name ?? "Synchronized CG Envelope"}
                  </CardTitle>
                  <CardDescription>
                    Updates live alongside every drag-and-drop or station load change.
                  </CardDescription>
                </div>
                <StatusIndicator
                  variant={envelopeBadge.variant}
                  label={envelopeBadge.label}
                />
              </div>
            </CardHeader>
            <CardContent className="pt-4">
              <CgEnvelopeChart
                profile={effectiveProfile}
                envelope={activeEnvelope}
                calculationResult={calculationResult}
                evaluationResult={evaluationResult}
                showZeroFuelPoint
                compact
              />
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-6">
          <EvaluationDiagnostics
            profile={effectiveProfile}
            evaluation={evaluationResult}
            compact
          />
        </div>
      </div>
    </div>
  );
}
