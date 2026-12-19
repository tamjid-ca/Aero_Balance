"use client";

import { RotateCcw } from "lucide-react";
import { DecimalInput } from "@/components/common/decimal-input";
import { StatusIndicator } from "@/components/common/status-indicator";
import type { EmptyBaselineOverride } from "@/components/providers/loading-state-provider";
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
import type { AircraftProfile, EmptyInputMode } from "@/domain/aircraft";
import {
  formatArm,
  formatMoment,
  type WeightAndBalanceResult,
} from "@/domain/calculations";

interface EmptyBaselineCardProps {
  profile: AircraftProfile;
  effectiveProfile: AircraftProfile;
  result: WeightAndBalanceResult | null;
  isModified: boolean;
  onChangeBaseline: (next: EmptyBaselineOverride) => void;
  onResetBaseline: () => void;
}

export function EmptyBaselineCard({
  profile,
  effectiveProfile,
  result,
  isModified,
  onChangeBaseline,
  onResetBaseline,
}: EmptyBaselineCardProps) {
  const issues = result?.issues.filter((issue) => !issue.itemId) ?? [];
  const weightIssue = issues.find((i) => i.field === "emptyWeight");
  const armIssue = issues.find((i) => i.field === "emptyArm");
  const momentIssue = issues.find((i) => i.field === "emptyMoment");

  const currentMode = effectiveProfile.emptyInputMode;

  const handleModeChange = (nextMode: EmptyInputMode) => {
    if (nextMode === "arm") {
      const derivedArm =
        result?.status === "valid" && result.emptyArm !== null
          ? result.emptyArm
          : (profile.emptyArm ?? 0);
      onChangeBaseline({
        emptyWeight: effectiveProfile.emptyWeight,
        emptyInputMode: "arm",
        emptyArm: derivedArm,
      });
    } else {
      const derivedMoment =
        result?.status === "valid" && result.emptyMoment !== null
          ? result.emptyMoment
          : (profile.emptyMoment ??
            (profile.emptyArm !== undefined
              ? profile.emptyWeight * profile.emptyArm
              : 0));
      onChangeBaseline({
        emptyWeight: effectiveProfile.emptyWeight,
        emptyInputMode: "moment",
        emptyMoment: derivedMoment,
      });
    }
  };

  return (
    <Card className="border-border bg-card shadow-xs">
      <CardHeader className="border-b border-border/60">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle className="text-base font-semibold">
              Empty Aircraft Baseline
            </CardTitle>
            {isModified ? (
              <StatusIndicator variant="caution" label="Simulation Override" />
            ) : (
              <StatusIndicator variant="neutral" label="Profile Default" />
            )}
          </div>
          {isModified ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onResetBaseline}
              className="min-h-11 sm:min-h-9"
            >
              <RotateCcw aria-hidden="true" className="size-4" />
              Reset Baseline
            </Button>
          ) : null}
        </div>
        <CardDescription>
          Datum: {profile.datumDescription} Adjusting these fields simulates empty
          weight or empty moment shifts without altering the saved profile.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4 pt-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1.5">
          <Label htmlFor="calc-empty-weight">
            Basic Empty Weight ({profile.units.weight})
          </Label>
          <DecimalInput
            id="calc-empty-weight"
            value={effectiveProfile.emptyWeight}
            aria-invalid={Boolean(weightIssue)}
            onValueChange={(nextWeight) =>
              onChangeBaseline({
                emptyWeight: nextWeight ?? Number.NaN,
                emptyInputMode: currentMode,
                emptyArm: effectiveProfile.emptyArm,
                emptyMoment: effectiveProfile.emptyMoment,
              })
            }
          />
          {weightIssue ? (
            <p className="text-xs text-destructive">{weightIssue.message}</p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="calc-empty-mode">Empty Input Mode</Label>
          <Select
            value={currentMode}
            onValueChange={(value) => handleModeChange(value as EmptyInputMode)}
          >
            <SelectTrigger id="calc-empty-mode" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="arm">Empty Arm ({profile.units.arm})</SelectItem>
              <SelectItem value="moment">
                Empty Moment ({profile.units.moment})
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        {currentMode === "arm" ? (
          <div className="space-y-1.5">
            <Label htmlFor="calc-empty-arm">Empty Arm ({profile.units.arm})</Label>
            <DecimalInput
              id="calc-empty-arm"
              value={effectiveProfile.emptyArm}
              aria-invalid={Boolean(armIssue)}
              onValueChange={(nextArm) =>
                onChangeBaseline({
                  emptyWeight: effectiveProfile.emptyWeight,
                  emptyInputMode: "arm",
                  emptyArm: nextArm ?? Number.NaN,
                })
              }
            />
            {armIssue ? (
              <p className="text-xs text-destructive">{armIssue.message}</p>
            ) : null}
          </div>
        ) : (
          <div className="space-y-1.5">
            <Label htmlFor="calc-empty-moment">
              Empty Moment ({profile.units.moment})
            </Label>
            <DecimalInput
              id="calc-empty-moment"
              value={effectiveProfile.emptyMoment}
              aria-invalid={Boolean(momentIssue)}
              onValueChange={(nextMoment) =>
                onChangeBaseline({
                  emptyWeight: effectiveProfile.emptyWeight,
                  emptyInputMode: "moment",
                  emptyMoment: nextMoment ?? Number.NaN,
                })
              }
            />
            {momentIssue ? (
              <p className="text-xs text-destructive">{momentIssue.message}</p>
            ) : null}
          </div>
        )}

        <div className="flex flex-col justify-center rounded-lg border border-border/80 bg-muted/30 px-3.5 py-2.5">
          <span className="text-xs text-muted-foreground">
            {currentMode === "arm"
              ? "Calculated Empty Moment"
              : "Derived Empty Arm (CG)"}
          </span>
          <span
            data-testid="calc-empty-derived"
            className="mt-0.5 font-mono text-base font-semibold text-foreground tabular-nums"
          >
            {result?.status === "valid"
              ? currentMode === "arm"
                ? formatMoment(result.emptyMoment, profile.units.moment, 0)
                : formatArm(result.emptyArm, profile.units.arm, 2)
              : "—"}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
