"use client";

import * as React from "react";
import Link from "next/link";
import { FlaskConical, Plane, Scale } from "lucide-react";
import { FieldHelpTooltip } from "@/components/common/field-help-tooltip";
import { StatusIndicator } from "@/components/common/status-indicator";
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
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FICTIONAL_DEMO_BADGE_TEXT, IMPERIAL_UNITS } from "@/domain/aircraft";
import { useUnitFormatters } from "@/hooks/use-unit-formatters";
import { CgEnvelopeChart } from "./cg-envelope-chart";
import { EvaluationDiagnostics } from "./evaluation-diagnostics";

export function EnvelopeWorkspace() {
  const { profiles, selectedProfile, selectProfile } = useAircraftProfiles();
  const {
    effectiveProfile,
    calculationResult,
    selectedEnvelopeId,
    setSelectedEnvelopeId,
    evaluationResult,
  } = useLoadingState();

  const fmt = useUnitFormatters(
    effectiveProfile?.units ?? selectedProfile?.units ?? IMPERIAL_UNITS
  );
  const [showZeroFuelPoint, setShowZeroFuelPoint] = React.useState(
    fmt.showZeroFuelOnEnvelope
  );

  if (!selectedProfile || !effectiveProfile || !evaluationResult) {
    return (
      <Card className="border-border bg-card shadow-xs">
        <CardContent className="flex flex-col items-center justify-center gap-3 py-10 text-center">
          <Plane aria-hidden="true" className="size-8 text-muted-foreground" />
          <p className="text-base font-semibold">No Aircraft Profile Selected</p>
          <Button asChild className="min-h-11 sm:min-h-9">
            <Link href="/aircraft">Open Aircraft Profiles</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const isDemo = selectedProfile.dataClassification === "demonstration";
  const activeEnvelope =
    effectiveProfile.cgEnvelopes.find((e) => e.id === selectedEnvelopeId) ??
    effectiveProfile.cgEnvelopes[0];
  const primaryEval = evaluationResult.primaryEnvelopeResult;
  const bounds = primaryEval?.boundsAtCurrentWeight;

  return (
    <div className="space-y-6">
      {/* Control Strip */}
      <Card className="border-border bg-card shadow-xs">
        <CardContent className="flex flex-col gap-4 py-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="grid flex-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="env-aircraft-select">Selected Aircraft Profile</Label>
              <Select value={selectedProfile.id} onValueChange={selectProfile}>
                <SelectTrigger id="env-aircraft-select" className="w-full">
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

            {effectiveProfile.cgEnvelopes.length > 0 ? (
              <div className="space-y-1.5">
                <Label htmlFor="env-polygon-select">Active CG Envelope</Label>
                <Select
                  value={activeEnvelope?.id ?? ""}
                  onValueChange={setSelectedEnvelopeId}
                >
                  <SelectTrigger id="env-polygon-select" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {effectiveProfile.cgEnvelopes.map((env) => (
                      <SelectItem key={env.id} value={env.id}>
                        {env.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : (
              <div className="flex items-end">
                <StatusIndicator variant="caution" label="No Envelope Configured" />
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <Checkbox
                id="env-show-zfw"
                checked={showZeroFuelPoint}
                onCheckedChange={(checked) => setShowZeroFuelPoint(Boolean(checked))}
              />
              <Label htmlFor="env-show-zfw" className="text-sm font-normal">
                Plot Zero-Fuel CG
              </Label>
            </div>
            <Button asChild variant="outline" size="sm" className="min-h-11 sm:min-h-9">
              <Link href="/calculator">
                <Scale aria-hidden="true" className="size-4" />
                Adjust Loading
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
            Envelope boundary coordinates shown below are synthetic educational limits
            for <strong>{selectedProfile.name}</strong>.
          </AlertDescription>
        </Alert>
      ) : null}

      {/* Main Chart Card */}
      <Card className="border-border bg-card shadow-xs">
        <CardHeader className="border-b border-border/60">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-1.5 text-lg font-semibold">
                {activeEnvelope?.name ?? "CG Envelope Plot"}
                <FieldHelpTooltip glossaryKey="cgEnvelope" />
              </CardTitle>
              <CardDescription>
                {activeEnvelope?.applicableConditions ??
                  "Polygonal Weight vs. CG boundary plotted strictly within configured vertices."}
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {calculationResult?.status === "valid" ? (
                <span className="rounded-md border border-border bg-muted/40 px-2.5 py-1 font-mono text-xs text-foreground tabular-nums">
                  {fmt.formatWeight(calculationResult.totalWeight)} @{" "}
                  {fmt.formatCg(calculationResult.cg)}
                </span>
              ) : null}
              {evaluationResult.cgEnvelopeState === "inside_envelope" ? (
                <StatusIndicator variant="success" label="Inside Envelope" />
              ) : evaluationResult.cgEnvelopeState === "outside_envelope" ? (
                <StatusIndicator variant="danger" label="Outside Envelope" />
              ) : (
                <StatusIndicator variant="caution" label="Unavailable" />
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-5">
          <CgEnvelopeChart
            profile={effectiveProfile}
            envelope={activeEnvelope}
            calculationResult={calculationResult}
            evaluationResult={evaluationResult}
            showZeroFuelPoint={showZeroFuelPoint}
          />
        </CardContent>
      </Card>

      {/* Diagnostics & Weight Limits Table */}
      <EvaluationDiagnostics profile={effectiveProfile} evaluation={evaluationResult} />

      {/* Interpolated Bounds at Current Weight + Vertices */}
      {activeEnvelope && primaryEval?.geometryValid ? (
        <Card className="border-border bg-card shadow-xs">
          <CardHeader className="border-b border-border/60">
            <CardTitle className="text-base font-semibold">
              Envelope Coordinates &amp; Active Weight Slice
            </CardTitle>
            <CardDescription>
              {bounds?.withinWeightRange &&
              bounds.forwardCg !== null &&
              bounds.aftCg !== null &&
              calculationResult?.totalWeight !== null
                ? `At ${fmt.formatWeight(calculationResult?.totalWeight)}, allowable CG span inside "${activeEnvelope.name}" is ${fmt.formatCg(bounds.forwardCg)} to ${fmt.formatCg(bounds.aftCg)}.`
                : "Configured polygon vertices defining this boundary (no extrapolation outside weight bounds)."}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-2 pt-4 sm:grid-cols-3 md:grid-cols-5">
            {activeEnvelope.vertices.map((vertex, idx) => (
              <div
                key={`${activeEnvelope.id}-v-${idx}`}
                className="rounded-md border border-border bg-muted/20 px-3 py-2 font-mono text-xs tabular-nums"
              >
                <span className="block font-sans text-[10px] font-medium text-muted-foreground uppercase">
                  Vertex {idx + 1}
                </span>
                <span>CG {fmt.formatCg(vertex.cg)}</span>
                <span className="block text-muted-foreground">
                  Wt {fmt.formatWeight(vertex.weight)}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
