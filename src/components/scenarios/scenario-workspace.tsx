"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BookmarkPlus,
  Copy,
  FlaskConical,
  Plane,
  Plus,
  RotateCcw,
  Scale,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import { StatusIndicator } from "@/components/common/status-indicator";
import { useAircraftProfiles } from "@/components/providers/aircraft-profile-provider";
import { useScenarios } from "@/components/providers/scenario-provider";
import { useDisplayPreferences } from "@/components/providers/settings-provider";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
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
import { FICTIONAL_DEMO_BADGE_TEXT } from "@/domain/aircraft";
import { formatCgInPreference, formatWeightInPreference } from "@/domain/calculations";
import { getCgEnvelopeBadge, getWeightLimitsBadge } from "./scenario-badges";
import { ScenarioComparisonView } from "./scenario-comparison-view";
import { ScenarioEditorCard } from "./scenario-editor-card";

export function ScenarioWorkspace() {
  const { profiles, selectedProfile, selectProfile } = useAircraftProfiles();
  const {
    scenarios,
    scenariosForSelectedProfile,
    snapshotsById,
    activeScenarioId,
    activeScenario,
    baselineScenarioId,
    comparedScenarioIds,
    comparisonResult,
    setActiveScenarioId,
    setBaselineScenarioId,
    toggleComparedScenario,
    captureWorkbenchAsScenario,
    createBlankScenario,
    duplicateScenarioById,
    patchScenario,
    addItemToScenario,
    updateItemInScenario,
    removeItemFromScenario,
    toggleItemInScenario,
    deleteScenarioById,
    loadScenarioIntoWorkbench,
    resetDemoScenarioPresets,
  } = useScenarios();

  const [showAllProfiles, setShowAllProfiles] = React.useState(false);
  const [appliedFeedbackId, setAppliedFeedbackId] = React.useState<string | null>(null);
  const { unitSystem, weightPrecisionDecimals, cgPrecisionDecimals } =
    useDisplayPreferences();

  if (!selectedProfile) {
    return (
      <Card className="border-border bg-card shadow-xs">
        <CardContent className="flex flex-col items-center justify-center gap-3 py-10 text-center">
          <Plane aria-hidden="true" className="size-8 text-muted-foreground" />
          <p className="text-base font-semibold">No Aircraft Profile Selected</p>
          <p className="max-w-md text-sm text-muted-foreground">
            Create or select an aircraft configuration before creating or comparing
            loading scenarios.
          </p>
          <Button asChild className="min-h-11 sm:min-h-9">
            <Link href="/aircraft">Open Aircraft Profiles</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const isDemo = selectedProfile.dataClassification === "demonstration";
  const visibleScenarios = showAllProfiles ? scenarios : scenariosForSelectedProfile;

  const handleApplyToWorkbench = (scenarioId: string) => {
    const ok = loadScenarioIntoWorkbench(scenarioId);
    if (ok) {
      setAppliedFeedbackId(scenarioId);
    }
  };

  return (
    <div className="space-y-6">
      {/* Control Strip */}
      <Card className="border-border bg-card shadow-xs">
        <CardContent className="flex flex-col gap-4 py-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="w-full max-w-sm space-y-1.5">
            <Label htmlFor="scenarios-aircraft-select">Selected Aircraft Profile</Label>
            <Select value={selectedProfile.id} onValueChange={selectProfile}>
              <SelectTrigger id="scenarios-aircraft-select" className="w-full">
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
            <Button
              type="button"
              size="sm"
              onClick={() => captureWorkbenchAsScenario()}
              className="min-h-11 sm:min-h-9"
            >
              <BookmarkPlus aria-hidden="true" className="size-4" />
              Capture Active Workbench
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => createBlankScenario()}
              className="min-h-11 sm:min-h-9"
            >
              <Plus aria-hidden="true" className="size-4" />
              New Blank Scenario
            </Button>
            {isDemo && selectedProfile.id === "demo-aerotrainer-at400" ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={resetDemoScenarioPresets}
                className="min-h-11 sm:min-h-9"
              >
                <RotateCcw aria-hidden="true" className="size-4" />
                Reset Demo Presets
              </Button>
            ) : null}
            <Button asChild variant="outline" size="sm" className="min-h-11 sm:min-h-9">
              <Link href="/calculator">
                <Scale aria-hidden="true" className="size-4" />
                Calculator
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm" className="min-h-11 sm:min-h-9">
              <Link href="/simulator">
                <SlidersHorizontal aria-hidden="true" className="size-4" />
                2D Simulator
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
            Demo presets for <strong>{selectedProfile.name}</strong> illustrate how
            balanced, nose-heavy, and aft-loaded weight conditions shift total weight,
            CG, and envelope compliance. All values are fictional educational examples.
          </AlertDescription>
        </Alert>
      ) : null}

      {/* Main Split: Scenario Library + Isolated Scenario Editor */}
      <div className="grid gap-6 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-5">
          <Card className="border-border bg-card shadow-xs">
            <CardHeader className="border-b border-border/60">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base font-semibold">
                    Scenario Library ({visibleScenarios.length})
                  </CardTitle>
                  <CardDescription>
                    Select a reference baseline, choose scenarios to compare, or
                    duplicate a case safely.
                  </CardDescription>
                </div>
                {profiles.length > 1 ? (
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="scenarios-show-all"
                      checked={showAllProfiles}
                      onCheckedChange={(checked) =>
                        setShowAllProfiles(Boolean(checked))
                      }
                    />
                    <Label htmlFor="scenarios-show-all" className="text-xs font-normal">
                      All aircraft profiles
                    </Label>
                  </div>
                ) : null}
              </div>
            </CardHeader>

            <CardContent className="space-y-3 pt-4">
              {visibleScenarios.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border bg-muted/20 p-6 text-center text-sm text-muted-foreground">
                  No scenarios saved for <strong>{selectedProfile.name}</strong> yet.
                  Click &ldquo;Capture Active Workbench&rdquo; or &ldquo;New Blank
                  Scenario&rdquo; above.
                </div>
              ) : (
                <div role="list" className="space-y-3">
                  {visibleScenarios.map((scenario) => {
                    const snapshot = snapshotsById[scenario.id];
                    const calc = snapshot?.calculation;
                    const evaluation = snapshot?.evaluation;
                    const units =
                      snapshot?.effectiveProfile?.units ?? selectedProfile.units;
                    const isBaseline = baselineScenarioId === scenario.id;
                    const isEditing = activeScenarioId === scenario.id;
                    const isCompared =
                      isBaseline || comparedScenarioIds.includes(scenario.id);
                    const weightBadge = getWeightLimitsBadge(
                      evaluation?.weightLimitsState
                    );
                    const envelopeBadge = getCgEnvelopeBadge(
                      evaluation?.cgEnvelopeState
                    );

                    return (
                      <div
                        key={scenario.id}
                        role="listitem"
                        data-testid={`scenario-card-${scenario.id}`}
                        className={`space-y-3 rounded-xl border p-3.5 transition-colors ${
                          isEditing
                            ? "border-sky-500 bg-sky-50/35"
                            : "border-border bg-muted/15"
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <h3 className="text-sm font-semibold text-foreground">
                                {scenario.name}
                              </h3>
                              {scenario.isDemoPreset ? (
                                <Badge variant="secondary" className="text-[10px]">
                                  Demo Preset
                                </Badge>
                              ) : null}
                              {isBaseline ? (
                                <StatusIndicator variant="info" label="Baseline" />
                              ) : null}
                            </div>
                            {scenario.description ? (
                              <p className="text-xs leading-relaxed text-muted-foreground">
                                {scenario.description}
                              </p>
                            ) : null}
                          </div>

                          <div className="flex items-center gap-2 pt-0.5">
                            <Checkbox
                              id={`compare-check-${scenario.id}`}
                              checked={isCompared}
                              disabled={isBaseline}
                              aria-label={`Compare ${scenario.name}`}
                              onCheckedChange={(checked) =>
                                toggleComparedScenario(scenario.id, Boolean(checked))
                              }
                            />
                            <Label
                              htmlFor={`compare-check-${scenario.id}`}
                              className="text-xs text-muted-foreground"
                            >
                              Compare
                            </Label>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 border-y border-border/50 py-2">
                          <div className="font-mono text-xs text-foreground tabular-nums">
                            {calc?.status === "valid"
                              ? `${formatWeightInPreference(calc.totalWeight, units.weight, unitSystem, weightPrecisionDecimals)} · CG ${formatCgInPreference(calc.cg, units.arm, unitSystem, cgPrecisionDecimals)}`
                              : snapshot?.profileFound
                                ? "Invalid input"
                                : "Profile unavailable"}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <StatusIndicator
                              variant={weightBadge.variant}
                              label={weightBadge.label}
                            />
                            <StatusIndicator
                              variant={envelopeBadge.variant}
                              label={envelopeBadge.label}
                            />
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <Button
                            type="button"
                            size="sm"
                            variant={isBaseline ? "secondary" : "outline"}
                            disabled={isBaseline}
                            onClick={() => setBaselineScenarioId(scenario.id)}
                            className="min-h-10 sm:min-h-8"
                          >
                            {isBaseline ? "Active Baseline" : "Set Baseline"}
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant={isEditing ? "secondary" : "outline"}
                            onClick={() => setActiveScenarioId(scenario.id)}
                            className="min-h-10 sm:min-h-8"
                          >
                            {isEditing ? "Editing" : "Edit"}
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => duplicateScenarioById(scenario.id)}
                            aria-label={`Duplicate ${scenario.name}`}
                            className="min-h-10 sm:min-h-8"
                          >
                            <Copy aria-hidden="true" className="size-3.5" />
                            Duplicate
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={!snapshot?.profileFound}
                            onClick={() => handleApplyToWorkbench(scenario.id)}
                            aria-label={`Apply ${scenario.name} to workbench`}
                            className="min-h-10 sm:min-h-8"
                          >
                            <ArrowUpRight aria-hidden="true" className="size-3.5" />
                            Apply
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => deleteScenarioById(scenario.id)}
                            aria-label={`Delete ${scenario.name}`}
                            className="min-h-10 text-destructive hover:bg-destructive/10 sm:min-h-8"
                          >
                            <Trash2 aria-hidden="true" className="size-3.5" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="xl:col-span-7">
          <ScenarioEditorCard
            scenario={activeScenario}
            snapshot={activeScenario ? snapshotsById[activeScenario.id] : undefined}
            profile={selectedProfile}
            onPatchScenario={patchScenario}
            onAddItem={addItemToScenario}
            onUpdateItem={updateItemInScenario}
            onRemoveItem={removeItemFromScenario}
            onToggleItem={toggleItemInScenario}
            onLoadIntoWorkbench={handleApplyToWorkbench}
            appliedFeedbackId={appliedFeedbackId}
          />
        </div>
      </div>

      {/* Side-by-Side Comparison Matrix */}
      <ScenarioComparisonView
        comparison={comparisonResult}
        units={selectedProfile.units}
      />
    </div>
  );
}
