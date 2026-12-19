"use client";

import Link from "next/link";
import { Crosshair, FlaskConical, Plane, RotateCcw, Sparkles } from "lucide-react";
import { StatusIndicator } from "@/components/common/status-indicator";
import { EvaluationDiagnostics } from "@/components/envelope/evaluation-diagnostics";
import { useAircraftProfiles } from "@/components/providers/aircraft-profile-provider";
import { useLoadingState } from "@/components/providers/loading-state-provider";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FICTIONAL_DEMO_BADGE_TEXT } from "@/domain/aircraft";
import { CalculationSummaryCards } from "./calculation-summary-cards";
import { EmptyBaselineCard } from "./empty-baseline-card";
import { LoadingItemsEditor } from "./loading-items-editor";
import { StationBreakdownCard } from "./station-breakdown-card";

export function CalculatorWorkspace() {
  const { profiles, selectedProfile, selectProfile } = useAircraftProfiles();
  const {
    activeItems,
    effectiveProfile,
    calculationResult,
    evaluationResult,
    isBaselineModified,
    canLoadDemoSample,
    addItem,
    updateItem,
    removeItem,
    toggleItem,
    setBaselineOverride,
    resetBaselineToProfile,
    resetItemsToZero,
    resetAllToProfileDefaults,
    loadFictionalDemoExample,
  } = useLoadingState();

  if (!selectedProfile || !effectiveProfile) {
    return (
      <Card className="border-border bg-card shadow-xs">
        <CardContent className="flex flex-col items-center justify-center gap-3 py-10 text-center">
          <Plane aria-hidden="true" className="size-8 text-muted-foreground" />
          <p className="text-base font-semibold">No Aircraft Profile Selected</p>
          <p className="max-w-md text-sm text-muted-foreground">
            Create or select an aircraft profile before running weight-and-balance
            calculations.
          </p>
          <Button asChild className="min-h-11 sm:min-h-9">
            <Link href="/aircraft">Open Aircraft Profiles</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const isDemo = selectedProfile.dataClassification === "demonstration";

  return (
    <div className="space-y-6">
      {/* Aircraft Selector & Reset Bar */}
      <Card className="border-border bg-card shadow-xs">
        <CardContent className="flex flex-col gap-4 py-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="grid flex-1 gap-3 sm:grid-cols-[minmax(240px,360px)_auto] sm:items-end">
            <div className="space-y-1.5">
              <Label htmlFor="calc-aircraft-select">Selected Aircraft Profile</Label>
              <Select value={selectedProfile.id} onValueChange={selectProfile}>
                <SelectTrigger id="calc-aircraft-select" className="w-full">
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
            <div className="flex flex-wrap items-center gap-2 pb-0.5">
              {isDemo ? (
                <StatusIndicator variant="demo" label="Fictional Demo" />
              ) : selectedProfile.validationStatus === "source_referenced" ? (
                <StatusIndicator variant="info" label="Source-Referenced" />
              ) : (
                <StatusIndicator variant="caution" label="Incomplete Source Data" />
              )}
              <Button asChild variant="ghost" size="sm" className="min-h-11 sm:min-h-8">
                <Link href="/aircraft">Edit Profile</Link>
              </Button>
            </div>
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
              <RotateCcw aria-hidden="true" className="size-4" />
              Reset All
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
            Calculations run live using synthetic demonstration geometry for{" "}
            <strong>{selectedProfile.name}</strong>. Use real POH/AFM data in a
            source-referenced profile for aircraft-specific study.
          </AlertDescription>
        </Alert>
      ) : null}

      <CalculationSummaryCards profile={effectiveProfile} result={calculationResult} />

      {evaluationResult ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold tracking-wider text-muted-foreground uppercase">
              Limit &amp; CG Envelope Status
            </h2>
            <Button asChild variant="outline" size="sm" className="min-h-11 sm:min-h-9">
              <Link href="/envelope">
                <Crosshair aria-hidden="true" className="size-4" />
                Inspect Envelope Chart
              </Link>
            </Button>
          </div>
          <EvaluationDiagnostics
            profile={effectiveProfile}
            evaluation={evaluationResult}
            compact
          />
        </div>
      ) : null}

      <EmptyBaselineCard
        profile={selectedProfile}
        effectiveProfile={effectiveProfile}
        result={calculationResult}
        isModified={isBaselineModified}
        onChangeBaseline={setBaselineOverride}
        onResetBaseline={resetBaselineToProfile}
      />

      <LoadingItemsEditor
        profile={effectiveProfile}
        items={activeItems}
        result={calculationResult}
        onAddItem={addItem}
        onUpdateItem={updateItem}
        onRemoveItem={removeItem}
        onToggleItem={toggleItem}
      />

      <StationBreakdownCard profile={effectiveProfile} result={calculationResult} />
    </div>
  );
}
