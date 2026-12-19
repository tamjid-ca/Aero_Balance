"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, Download, Plane, Printer } from "lucide-react";
import { DatePicker } from "@/components/common/date-picker";
import { FieldHelpTooltip } from "@/components/common/field-help-tooltip";
import { useAircraftProfiles } from "@/components/providers/aircraft-profile-provider";
import { useLoadingState } from "@/components/providers/loading-state-provider";
import { useScenarios } from "@/components/providers/scenario-provider";
import { useSettings } from "@/components/providers/settings-provider";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { calculateWeightAndBalance } from "@/domain/calculations";
import { evaluateWeightAndBalance } from "@/domain/envelope";
import { buildReportDocumentModel, downloadReportPdf } from "@/reports";
import { ReportPreview } from "./report-preview";

// Deterministic prerender fallback timestamp keeps Next 16 cacheComponents SSR clean.
const PRERENDER_FALLBACK_DATE = new Date("2026-12-18T00:00:00.000Z");

export function ReportWorkspace() {
  const { profiles } = useAircraftProfiles();
  const {
    activeItems,
    effectiveProfile: workbenchProfile,
    calculationResult: workbenchCalc,
    evaluationResult: workbenchEval,
    selectedEnvelopeId: workbenchEnvelopeId,
  } = useLoadingState();
  const { scenarios, snapshotsById } = useScenarios();
  const { settings } = useSettings();

  const [sourceKey, setSourceKey] = React.useState<string>("workbench");
  const [customConfigTitle, setCustomConfigTitle] = React.useState<string>("");
  const [studyDate, setStudyDate] = React.useState<string>("");
  const [generatedAt, setGeneratedAt] = React.useState<Date | null>(null);
  const [downloadedFilename, setDownloadedFilename] = React.useState<string | null>(
    null
  );

  React.useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (!cancelled) {
        setGeneratedAt(new Date());
      }
    });
    return () => {
      cancelled = true;
    };
  }, [sourceKey]);

  const resolvedContext = React.useMemo(() => {
    if (sourceKey !== "workbench" && sourceKey.startsWith("scenario:")) {
      const scenarioId = sourceKey.slice("scenario:".length);
      const snapshot = snapshotsById[scenarioId];
      if (snapshot?.effectiveProfile && snapshot.calculation && snapshot.evaluation) {
        return {
          profile: snapshot.effectiveProfile,
          defaultName: snapshot.scenario.name,
          description: snapshot.scenario.description,
          items: snapshot.scenario.items,
          calculationResult: snapshot.calculation,
          evaluationResult: snapshot.evaluation,
          selectedEnvelopeId: snapshot.scenario.selectedEnvelopeId,
        };
      }
    }

    const fallbackProfile = workbenchProfile ?? profiles[0];
    if (!fallbackProfile) {
      return null;
    }

    const calc =
      workbenchCalc ?? calculateWeightAndBalance(fallbackProfile, activeItems);
    const evalRes =
      workbenchEval ??
      evaluateWeightAndBalance(fallbackProfile, calc, {
        selectedEnvelopeId: workbenchEnvelopeId,
      });

    return {
      profile: fallbackProfile,
      defaultName: `Active Workbench — ${fallbackProfile.name}`,
      description:
        "Live loading configuration synchronized from the Calculator and 2D Simulator.",
      items: activeItems,
      calculationResult: calc,
      evaluationResult: evalRes,
      selectedEnvelopeId: workbenchEnvelopeId,
    };
  }, [
    sourceKey,
    snapshotsById,
    workbenchProfile,
    profiles,
    workbenchCalc,
    workbenchEval,
    workbenchEnvelopeId,
    activeItems,
  ]);

  const reportModel = React.useMemo(() => {
    if (!resolvedContext) {
      return null;
    }
    return buildReportDocumentModel({
      profile: resolvedContext.profile,
      configurationName: customConfigTitle.trim() || resolvedContext.defaultName,
      configurationDescription: resolvedContext.description,
      items: resolvedContext.items,
      calculationResult: resolvedContext.calculationResult,
      evaluationResult: resolvedContext.evaluationResult,
      selectedEnvelopeId: resolvedContext.selectedEnvelopeId,
      unitSystem: settings.unitSystem,
      weightDecimals: settings.weightPrecisionDecimals,
      cgDecimals: settings.cgPrecisionDecimals,
      studyDate: studyDate || undefined,
      generatedAt: generatedAt ?? PRERENDER_FALLBACK_DATE,
    });
  }, [resolvedContext, customConfigTitle, settings, studyDate, generatedAt]);

  if (!resolvedContext || !reportModel) {
    return (
      <Card className="border-border bg-card shadow-xs">
        <CardContent className="flex flex-col items-center justify-center gap-3 py-10 text-center">
          <Plane aria-hidden="true" className="size-8 text-muted-foreground" />
          <p className="text-base font-semibold">No Aircraft Profile Available</p>
          <Button asChild className="min-h-11 sm:min-h-9">
            <Link href="/aircraft">Configure Aircraft Profile</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const handleDownloadPdf = () => {
    const now = new Date();
    setGeneratedAt(now);
    const freshModel = buildReportDocumentModel({
      profile: resolvedContext.profile,
      configurationName: customConfigTitle.trim() || resolvedContext.defaultName,
      configurationDescription: resolvedContext.description,
      items: resolvedContext.items,
      calculationResult: resolvedContext.calculationResult,
      evaluationResult: resolvedContext.evaluationResult,
      selectedEnvelopeId: resolvedContext.selectedEnvelopeId,
      unitSystem: settings.unitSystem,
      weightDecimals: settings.weightPrecisionDecimals,
      cgDecimals: settings.cgPrecisionDecimals,
      studyDate: studyDate || undefined,
      generatedAt: now,
    });
    const savedName = downloadReportPdf(freshModel);
    setDownloadedFilename(savedName);
  };

  return (
    <div className="space-y-6">
      {/* Report Configuration & Export Controls (hidden during window.print()) */}
      <Card className="border-border bg-card shadow-xs print:hidden">
        <CardHeader className="border-b border-border/60">
          <CardTitle className="text-base font-semibold">
            Report Source &amp; Export Controls
          </CardTitle>
          <CardDescription>
            Choose whether to export the active Calculator/Simulator workbench or a
            saved loading scenario as a multi-page educational PDF.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 pt-5">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="report-source-select">Loading Source</Label>
              <Select
                value={sourceKey}
                onValueChange={(nextKey) => {
                  setSourceKey(nextKey);
                  setDownloadedFilename(null);
                }}
              >
                <SelectTrigger id="report-source-select" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="workbench">
                    Active Workbench ({workbenchProfile?.name ?? "Default"})
                  </SelectItem>
                  {scenarios.map((scen) => (
                    <SelectItem key={scen.id} value={`scenario:${scen.id}`}>
                      Scenario: {scen.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="report-custom-title">
                Custom Configuration Title (Optional)
              </Label>
              <Input
                id="report-custom-title"
                value={customConfigTitle}
                onChange={(e) => setCustomConfigTitle(e.target.value)}
                placeholder={resolvedContext.defaultName}
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-1">
                <Label htmlFor="report-study-date">Study / Session Date</Label>
                <FieldHelpTooltip glossaryKey="reportDate" />
              </div>
              <DatePicker
                id="report-study-date"
                value={studyDate}
                onChange={setStudyDate}
                placeholder="Pick study date (optional)"
                allowClear
                aria-label="Pick study date for report header"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              data-testid="download-pdf-btn"
              onClick={handleDownloadPdf}
              className="min-h-11 sm:min-h-9"
            >
              <Download aria-hidden="true" className="size-4" />
              Download PDF Report
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                if (typeof window !== "undefined") {
                  window.print();
                }
              }}
              className="min-h-11 sm:min-h-9"
            >
              <Printer aria-hidden="true" className="size-4" />
              Print Report View
            </Button>
          </div>

          {downloadedFilename ? (
            <Alert
              role="status"
              className="border-emerald-300 bg-emerald-50 text-emerald-950"
            >
              <CheckCircle2 aria-hidden="true" className="size-4 text-emerald-700" />
              <AlertDescription>
                Generated and downloaded{" "}
                <strong className="font-mono">{downloadedFilename}</strong> using{" "}
                {settings.weightPrecisionDecimals}-decimal weight and{" "}
                {settings.cgPrecisionDecimals}-decimal CG precision settings.
              </AlertDescription>
            </Alert>
          ) : null}
        </CardContent>
      </Card>

      {/* Live Printable Report Document Preview */}
      <ReportPreview
        model={reportModel}
        profile={resolvedContext.profile}
        calculationResult={resolvedContext.calculationResult}
        evaluationResult={resolvedContext.evaluationResult}
        selectedEnvelopeId={resolvedContext.selectedEnvelopeId}
      />
    </div>
  );
}
