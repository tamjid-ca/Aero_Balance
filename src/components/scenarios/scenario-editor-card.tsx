"use client";

import * as React from "react";
import { ArrowUpRight, Lock, Plus, Trash2 } from "lucide-react";
import { DecimalInput } from "@/components/common/decimal-input";
import { FieldHelpTooltip } from "@/components/common/field-help-tooltip";
import { StatusIndicator } from "@/components/common/status-indicator";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { IMPERIAL_UNITS, type AircraftProfile } from "@/domain/aircraft";
import type { LoadingItem } from "@/domain/loading";
import type {
  LoadingScenario,
  ScenarioEvaluationSnapshot,
  UpdateScenarioPatch,
} from "@/domain/scenarios";
import { useUnitFormatters } from "@/hooks/use-unit-formatters";
import { getCgEnvelopeBadge, getWeightLimitsBadge } from "./scenario-badges";

interface ScenarioEditorCardProps {
  scenario: LoadingScenario | undefined;
  snapshot: ScenarioEvaluationSnapshot | undefined;
  profile: AircraftProfile | undefined;
  onPatchScenario: (scenarioId: string, patch: UpdateScenarioPatch) => void;
  onAddItem: (scenarioId: string, item: Omit<LoadingItem, "id">) => void;
  onUpdateItem: (
    scenarioId: string,
    itemId: string,
    patch: Partial<Omit<LoadingItem, "id">>
  ) => void;
  onRemoveItem: (scenarioId: string, itemId: string) => void;
  onToggleItem: (scenarioId: string, itemId: string, enabled?: boolean) => void;
  onLoadIntoWorkbench: (scenarioId: string) => void;
  appliedFeedbackId: string | null;
}

export function ScenarioEditorCard({
  scenario,
  snapshot,
  profile,
  onPatchScenario,
  onAddItem,
  onUpdateItem,
  onRemoveItem,
  onToggleItem,
  onLoadIntoWorkbench,
  appliedFeedbackId,
}: ScenarioEditorCardProps) {
  const resolvedProfile = snapshot?.effectiveProfile ?? profile;
  const fmt = useUnitFormatters(resolvedProfile?.units ?? IMPERIAL_UNITS);

  if (!scenario) {
    return (
      <Card className="border-border bg-card shadow-xs">
        <CardContent className="py-10 text-center text-sm text-muted-foreground">
          Select or create a scenario from the Scenario Library to edit its
          configuration and loads independently.
        </CardContent>
      </Card>
    );
  }

  const calc = snapshot?.calculation;
  const evaluation = snapshot?.evaluation;
  const isCalcValid = calc?.status === "valid";
  const weightBadge = getWeightLimitsBadge(evaluation?.weightLimitsState);
  const envelopeBadge = getCgEnvelopeBadge(evaluation?.cgEnvelopeState);
  const defaultStation = resolvedProfile?.stations[0];

  return (
    <Card
      data-testid="scenario-editor-card"
      className="border-border bg-card shadow-xs"
    >
      <CardHeader className="border-b border-border/60">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <CardTitle className="text-base font-semibold">
              Isolated Scenario Editor
            </CardTitle>
            <CardDescription className="flex items-center gap-1.5">
              <Lock aria-hidden="true" className="size-3.5 text-sky-700" />
              Edits here affect only{" "}
              <strong className="text-foreground">{scenario.name}</strong> and never
              mutate sibling scenarios.
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {appliedFeedbackId === scenario.id ? (
              <StatusIndicator variant="success" label="Applied to Workbench" />
            ) : null}
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={!snapshot?.profileFound}
              onClick={() => onLoadIntoWorkbench(scenario.id)}
              className="min-h-11 sm:min-h-9"
            >
              <ArrowUpRight aria-hidden="true" className="size-4" />
              Apply to Workbench
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-5 pt-5">
        {/* Live Calculated Telemetry for This Scenario */}
        <div className="grid gap-3 rounded-lg border border-border/80 bg-muted/25 p-3.5 sm:grid-cols-4">
          <div>
            <span className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground uppercase">
              Total Weight <FieldHelpTooltip glossaryKey="weight" />
            </span>
            <span
              data-testid="editor-scenario-weight"
              className="font-mono text-base font-semibold tabular-nums"
            >
              {isCalcValid && resolvedProfile
                ? fmt.formatWeight(calc.totalWeight)
                : "—"}
            </span>
          </div>
          <div>
            <span className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground uppercase">
              Total Moment <FieldHelpTooltip glossaryKey="moment" />
            </span>
            <span className="font-mono text-base font-semibold tabular-nums">
              {isCalcValid && resolvedProfile
                ? fmt.formatMoment(calc.totalMoment)
                : "—"}
            </span>
          </div>
          <div>
            <span className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground uppercase">
              Scenario CG <FieldHelpTooltip glossaryKey="cg" />
            </span>
            <span
              data-testid="editor-scenario-cg"
              className="font-mono text-base font-semibold text-sky-700 tabular-nums"
            >
              {isCalcValid && resolvedProfile ? fmt.formatCg(calc.cg) : "—"}
            </span>
          </div>
          <div className="flex flex-col justify-center gap-1.5">
            <StatusIndicator variant={weightBadge.variant} label={weightBadge.label} />
            <StatusIndicator
              variant={envelopeBadge.variant}
              label={envelopeBadge.label}
            />
          </div>
        </div>

        {/* Scenario Metadata */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="scenario-name-input">Scenario Name</Label>
            <Input
              id="scenario-name-input"
              value={scenario.name}
              onChange={(e) => onPatchScenario(scenario.id, { name: e.target.value })}
            />
          </div>

          {resolvedProfile && resolvedProfile.cgEnvelopes.length > 0 ? (
            <div className="space-y-1.5">
              <Label htmlFor="scenario-envelope-select">Evaluated CG Envelope</Label>
              <Select
                value={
                  scenario.selectedEnvelopeId ??
                  resolvedProfile.cgEnvelopes[0]?.id ??
                  ""
                }
                onValueChange={(value) =>
                  onPatchScenario(scenario.id, { selectedEnvelopeId: value })
                }
              >
                <SelectTrigger id="scenario-envelope-select" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {resolvedProfile.cgEnvelopes.map((env) => (
                    <SelectItem key={env.id} value={env.id}>
                      {env.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="scenario-notes-input">Notes / Study Objective</Label>
          <Textarea
            id="scenario-notes-input"
            rows={2}
            value={scenario.description ?? ""}
            placeholder="Optional description of mission, passenger, cargo, or fuel assumption..."
            onChange={(e) =>
              onPatchScenario(scenario.id, { description: e.target.value })
            }
          />
        </div>

        {/* Scenario Items */}
        <div className="space-y-3 border-t border-border/60 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Scenario Loading Items ({scenario.items.length})
              </h3>
              {scenario.baselineOverride ? (
                <p className="text-xs text-amber-800">
                  Custom baseline override stored (
                  {fmt.formatWeight(scenario.baselineOverride.emptyWeight)}).
                </p>
              ) : null}
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={!resolvedProfile || !defaultStation}
              onClick={() => {
                if (!resolvedProfile || !defaultStation) return;
                onAddItem(scenario.id, {
                  label: `${defaultStation.name} Load`,
                  category: defaultStation.category,
                  stationId: defaultStation.id,
                  weight: 0,
                  weightUnit: resolvedProfile.units.weight,
                  armUnit: resolvedProfile.units.arm,
                  enabled: true,
                });
              }}
              className="min-h-11 sm:min-h-9"
            >
              <Plus aria-hidden="true" className="size-4" />
              Add Scenario Item
            </Button>
          </div>

          {!resolvedProfile ? (
            <p className="text-sm text-amber-800">
              Referenced aircraft profile ({scenario.aircraftProfileId}) is no longer
              available; item stations cannot be resolved.
            </p>
          ) : scenario.items.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border bg-muted/20 p-5 text-center text-xs text-muted-foreground">
              Zero loading items configured in this scenario (empty baseline only).
            </div>
          ) : (
            <div className="space-y-2.5">
              {scenario.items.map((item, idx) => {
                const itemCalc = isCalcValid
                  ? calc.items.find((r) => r.id === item.id)
                  : undefined;

                return (
                  <div
                    key={item.id}
                    data-testid={`scenario-item-row-${idx}`}
                    className="grid gap-3 rounded-lg border border-border bg-muted/15 p-3 sm:grid-cols-12 sm:items-end"
                  >
                    <div className="flex items-center gap-2 sm:col-span-4">
                      <Checkbox
                        id={`scen-item-enable-${item.id}`}
                        checked={item.enabled}
                        aria-label={`Include ${item.label}`}
                        onCheckedChange={(checked) =>
                          onToggleItem(scenario.id, item.id, Boolean(checked))
                        }
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <Label
                          htmlFor={`scen-item-label-${item.id}`}
                          className="text-[11px]"
                        >
                          Item Label
                        </Label>
                        <Input
                          id={`scen-item-label-${item.id}`}
                          value={item.label}
                          onChange={(e) =>
                            onUpdateItem(scenario.id, item.id, {
                              label: e.target.value,
                            })
                          }
                          className="h-9 bg-card text-xs"
                        />
                      </div>
                    </div>

                    <div className="space-y-1 sm:col-span-4">
                      <Label
                        htmlFor={`scen-item-station-${item.id}`}
                        className="text-[11px]"
                      >
                        Loading Station
                      </Label>
                      <Select
                        value={item.stationId ?? ""}
                        onValueChange={(nextStationId) => {
                          const targetStation = resolvedProfile.stations.find(
                            (st) => st.id === nextStationId
                          );
                          onUpdateItem(scenario.id, item.id, {
                            stationId: nextStationId,
                            category: targetStation?.category ?? item.category,
                            customArm: undefined,
                          });
                        }}
                      >
                        <SelectTrigger
                          id={`scen-item-station-${item.id}`}
                          className="h-9 w-full bg-card text-xs"
                        >
                          <SelectValue placeholder="Custom arm" />
                        </SelectTrigger>
                        <SelectContent>
                          {resolvedProfile.stations.map((st) => (
                            <SelectItem key={st.id} value={st.id}>
                              {st.name} ({fmt.formatArm(st.arm)})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1 sm:col-span-2">
                      <Label
                        htmlFor={`scen-item-weight-${item.id}`}
                        className="text-[11px]"
                      >
                        Weight ({fmt.weightUnit})
                      </Label>
                      <DecimalInput
                        id={`scen-item-weight-${item.id}`}
                        value={fmt.toInputWeight(item.weight)}
                        onValueChange={(val) =>
                          onUpdateItem(scenario.id, item.id, {
                            weight: fmt.fromInputWeight(val) ?? Number.NaN,
                          })
                        }
                        className="h-9 bg-card font-mono text-xs"
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2 sm:col-span-2 sm:justify-end">
                      <span className="font-mono text-xs text-muted-foreground tabular-nums">
                        {!item.enabled
                          ? "Off"
                          : itemCalc
                            ? fmt.formatMoment(itemCalc.moment)
                            : "—"}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Remove ${item.label}`}
                        onClick={() => onRemoveItem(scenario.id, item.id)}
                        className="size-10 shrink-0 text-destructive hover:bg-destructive/10 sm:size-9"
                      >
                        <Trash2 aria-hidden="true" className="size-4" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
