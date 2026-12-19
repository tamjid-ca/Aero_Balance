"use client";

import * as React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  HardDrive,
  RefreshCw,
  Ruler,
  Trash2,
  Upload,
} from "lucide-react";
import { FieldHelpTooltip } from "@/components/common/field-help-tooltip";
import { StatusIndicator } from "@/components/common/status-indicator";
import { useAircraftProfiles } from "@/components/providers/aircraft-profile-provider";
import { useLoadingState } from "@/components/providers/loading-state-provider";
import { useScenarios } from "@/components/providers/scenario-provider";
import { useSettings } from "@/components/providers/settings-provider";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  formatCgInPreference,
  formatWeightInPreference,
  resolveDisplayUnits,
} from "@/domain/calculations";
import type { UnitSystemPreference } from "@/persistence";

function formatBytes(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  return `${(bytes / 1024).toFixed(1)} KB`;
}

export function SettingsWorkspace() {
  const { profiles } = useAircraftProfiles();
  const { sessionsByProfile } = useLoadingState();
  const { scenarios } = useScenarios();
  const {
    settings,
    allPersistenceNotices,
    lastSaveError,
    usageSummary,
    updateSettings,
    refreshStorageSummary,
    exportWorkspaceBackupJson,
    importWorkspaceBackupJson,
    clearAllSavedData,
  } = useSettings();

  const [confirmClearOpen, setConfirmClearOpen] = React.useState(false);
  const [backupJsonInput, setBackupJsonInput] = React.useState("");
  const [importFeedback, setImportFeedback] = React.useState<{
    kind: "success" | "error";
    message: string;
    warnings?: string[];
  } | null>(null);

  React.useEffect(() => {
    void refreshStorageSummary();
  }, [refreshStorageSummary]);

  const handleDownloadBackup = () => {
    const json = exportWorkspaceBackupJson();
    setBackupJsonInput(json);

    if (typeof window === "undefined") {
      return;
    }

    let objectUrl: string | null = null;
    try {
      const blob = new Blob([json], { type: "application/json" });
      if (typeof URL.createObjectURL === "function") {
        objectUrl = URL.createObjectURL(blob);
      }
    } catch {
      objectUrl = null;
    }

    const link = document.createElement("a");
    link.href =
      objectUrl ?? `data:application/json;charset=utf-8,${encodeURIComponent(json)}`;
    link.download = `aerobalance-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();

    if (objectUrl && typeof URL.revokeObjectURL === "function") {
      URL.revokeObjectURL(objectUrl);
    }
  };

  const handleFileImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    const text = await file.text();
    setBackupJsonInput(text);
    const res = await importWorkspaceBackupJson(text);
    if (res.ok) {
      setImportFeedback({
        kind: "success",
        message: `Restored ${res.bundle.profiles.profiles.length} aircraft profile(s) and ${res.bundle.scenarios.scenarios.length} scenario(s) from "${file.name}".`,
        warnings: res.warnings,
      });
    } else {
      setImportFeedback({
        kind: "error",
        message: res.error,
      });
    }
    event.target.value = "";
  };

  const handleRestoreFromTextarea = async () => {
    if (!backupJsonInput.trim()) {
      setImportFeedback({
        kind: "error",
        message: "Paste or upload a valid AeroBalance JSON backup first.",
      });
      return;
    }
    const res = await importWorkspaceBackupJson(backupJsonInput);
    if (res.ok) {
      setImportFeedback({
        kind: "success",
        message: `Restored ${res.bundle.profiles.profiles.length} aircraft profile(s) and ${res.bundle.scenarios.scenarios.length} scenario(s).`,
        warnings: res.warnings,
      });
    } else {
      setImportFeedback({
        kind: "error",
        message: res.error,
      });
    }
  };

  const handleClearStorage = async () => {
    await clearAllSavedData();
    setConfirmClearOpen(false);
    setImportFeedback({
      kind: "success",
      message:
        "Cleared all saved local AeroBalance data and restored clean fictional demo defaults.",
    });
  };

  return (
    <div className="space-y-6">
      {/* Recovery / Quota Alerts */}
      {allPersistenceNotices.length > 0 || lastSaveError ? (
        <Alert role="alert" className="border-amber-300 bg-amber-50 text-amber-950">
          <AlertTriangle aria-hidden="true" className="size-4 text-amber-800" />
          <AlertTitle className="font-semibold">
            Storage Recovery &amp; Validation Notice
          </AlertTitle>
          <AlertDescription className="space-y-1 text-amber-900">
            {lastSaveError ? <p>{lastSaveError}</p> : null}
            {allPersistenceNotices.map((notice, idx) => (
              <p key={idx}>{notice}</p>
            ))}
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Measurement & Display Preferences */}
        <Card className="border-border bg-card shadow-xs lg:col-span-5">
          <CardHeader className="border-b border-border/60">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-base font-semibold">
                <Ruler aria-hidden="true" className="size-4 text-sky-700" />
                Units &amp; Display Preferences
              </CardTitle>
              <StatusIndicator
                variant="info"
                label={
                  settings.unitSystem === "metric_kg_mm"
                    ? "Metric (kg / mm)"
                    : "Imperial (lb / in)"
                }
              />
            </div>
            <CardDescription>
              Global measurement conventions and decimal display precision synchronized
              across all dashboards, tables, charts, and PDF reports.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4 pt-5">
            <div className="space-y-1.5">
              <div className="flex items-center gap-1">
                <Label htmlFor="settings-unit-system">
                  Global Measurement Unit System
                </Label>
                <FieldHelpTooltip glossaryKey="unitSystem" />
              </div>
              <Select
                value={settings.unitSystem}
                onValueChange={(value) => {
                  if (value === "imperial_lb_in" || value === "metric_kg_mm") {
                    updateSettings({ unitSystem: value as UnitSystemPreference });
                  }
                }}
              >
                <SelectTrigger
                  id="settings-unit-system"
                  data-testid="settings-unit-system"
                  className="w-full"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="imperial_lb_in">
                    Imperial Standard (lb · in · lb-in)
                  </SelectItem>
                  <SelectItem value="metric_kg_mm">
                    Metric SI Standard (kg · mm · kg-mm)
                  </SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Internal math always retains full IEEE-754 floating-point precision in
                each profile&apos;s native unit system (
                {resolveDisplayUnits(settings.unitSystem).weight},{" "}
                {resolveDisplayUnits(settings.unitSystem).arm},{" "}
                {resolveDisplayUnits(settings.unitSystem).moment}) without mixing units.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <div className="flex items-center gap-1">
                  <Label htmlFor="settings-weight-decimals">
                    Global Weight Decimals
                  </Label>
                  <FieldHelpTooltip glossaryKey="precision" />
                </div>
                <Select
                  value={String(settings.weightPrecisionDecimals)}
                  onValueChange={(value) => {
                    const num = Number(value);
                    if (num === 0 || num === 1 || num === 2) {
                      updateSettings({ weightPrecisionDecimals: num });
                    }
                  }}
                >
                  <SelectTrigger id="settings-weight-decimals" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0">
                      0 decimals (
                      {formatWeightInPreference(2300, "lb", settings.unitSystem, 0)})
                    </SelectItem>
                    <SelectItem value="1">
                      1 decimal (
                      {formatWeightInPreference(2300, "lb", settings.unitSystem, 1)})
                    </SelectItem>
                    <SelectItem value="2">
                      2 decimals (
                      {formatWeightInPreference(2300, "lb", settings.unitSystem, 2)})
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center gap-1">
                  <Label htmlFor="settings-cg-decimals">
                    Global CG &amp; Arm Decimals
                  </Label>
                  <FieldHelpTooltip glossaryKey="precision" />
                </div>
                <Select
                  value={String(settings.cgPrecisionDecimals)}
                  onValueChange={(value) => {
                    const num = Number(value);
                    if (num === 1 || num === 2 || num === 3) {
                      updateSettings({ cgPrecisionDecimals: num });
                    }
                  }}
                >
                  <SelectTrigger id="settings-cg-decimals" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">
                      1 decimal (
                      {formatCgInPreference(42.587, "in", settings.unitSystem, 1)})
                    </SelectItem>
                    <SelectItem value="2">
                      2 decimals (
                      {formatCgInPreference(42.587, "in", settings.unitSystem, 2)})
                    </SelectItem>
                    <SelectItem value="3">
                      3 decimals (
                      {formatCgInPreference(42.587, "in", settings.unitSystem, 3)})
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-3 border-t border-border/60 pt-3">
              <div className="flex items-start gap-2.5">
                <Checkbox
                  id="settings-show-zfw"
                  checked={settings.showZeroFuelOnEnvelope}
                  onCheckedChange={(checked) =>
                    updateSettings({ showZeroFuelOnEnvelope: Boolean(checked) })
                  }
                />
                <Label
                  htmlFor="settings-show-zfw"
                  className="text-sm leading-snug font-normal"
                >
                  Show Zero-Fuel CG markers on envelope plots by default
                </Label>
              </div>

              <div className="flex items-start gap-2.5">
                <Checkbox
                  id="settings-confirm-clear"
                  checked={settings.confirmBeforeClearingStorage}
                  onCheckedChange={(checked) =>
                    updateSettings({
                      confirmBeforeClearingStorage: Boolean(checked),
                    })
                  }
                />
                <Label
                  htmlFor="settings-confirm-clear"
                  className="text-sm leading-snug font-normal"
                >
                  Require two-step confirmation before clearing local storage
                </Label>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Browser Local Storage Health & Controls */}
        <Card className="border-border bg-card shadow-xs lg:col-span-7">
          <CardHeader className="border-b border-border/60">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-base font-semibold">
                <HardDrive aria-hidden="true" className="size-4 text-sky-700" />
                Local Browser Persistence
              </CardTitle>
              <StatusIndicator
                variant={usageSummary?.storageAvailable ? "success" : "caution"}
                label={
                  usageSummary?.storageAvailable
                    ? "localStorage Active"
                    : "Session Fallback"
                }
              />
            </div>
            <CardDescription>
              Custom aircraft profiles, active loading configurations, scenarios, and
              preferences save automatically to local browser storage without altering
              math outputs.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4 pt-5">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-border bg-muted/20 p-3">
                <span className="block text-[11px] font-medium text-muted-foreground uppercase">
                  Aircraft Profiles
                </span>
                <span
                  data-testid="settings-profile-count"
                  className="font-mono text-lg font-semibold tabular-nums"
                >
                  {profiles.length}
                </span>
              </div>
              <div className="rounded-lg border border-border bg-muted/20 p-3">
                <span className="block text-[11px] font-medium text-muted-foreground uppercase">
                  Workbench Sessions
                </span>
                <span className="font-mono text-lg font-semibold tabular-nums">
                  {Object.keys(sessionsByProfile).length}
                </span>
              </div>
              <div className="rounded-lg border border-border bg-muted/20 p-3">
                <span className="block text-[11px] font-medium text-muted-foreground uppercase">
                  Saved Scenarios
                </span>
                <span
                  data-testid="settings-scenario-count"
                  className="font-mono text-lg font-semibold tabular-nums"
                >
                  {scenarios.length}
                </span>
              </div>
            </div>

            {usageSummary ? (
              <div className="space-y-2 rounded-lg border border-border p-3.5 text-xs">
                <div className="flex items-center justify-between font-semibold text-foreground">
                  <span>Persisted Browser Footprint</span>
                  <span
                    data-testid="settings-total-bytes"
                    className="font-mono tabular-nums"
                  >
                    {formatBytes(usageSummary.totalBytes)}
                  </span>
                </div>
                <div className="divide-y divide-border/60">
                  {usageSummary.buckets.map((bucket) => (
                    <div
                      key={bucket.key}
                      className="flex items-center justify-between py-1.5 text-muted-foreground"
                    >
                      <span>{bucket.label}</span>
                      <span className="font-mono tabular-nums">
                        {bucket.hasData ? formatBytes(bucket.bytes) : "Empty (default)"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-2 rounded-lg border border-border p-3.5">
                <div className="flex items-center justify-between">
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-4 w-16" />
                </div>
                <Skeleton className="h-6 w-full" />
                <Skeleton className="h-6 w-full" />
                <Skeleton className="h-6 w-3/4" />
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void refreshStorageSummary()}
                className="min-h-11 sm:min-h-9"
              >
                <RefreshCw aria-hidden="true" className="size-4" />
                Refresh Usage
              </Button>

              {!confirmClearOpen ? (
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={() => {
                    if (settings.confirmBeforeClearingStorage) {
                      setConfirmClearOpen(true);
                    } else {
                      void handleClearStorage();
                    }
                  }}
                  className="min-h-11 sm:min-h-9"
                >
                  <Trash2 aria-hidden="true" className="size-4" />
                  Clear All Local Data
                </Button>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={() => void handleClearStorage()}
                    className="min-h-11 sm:min-h-9"
                  >
                    Confirm Clear Storage
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setConfirmClearOpen(false)}
                    className="min-h-11 sm:min-h-9"
                  >
                    Cancel
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Schema-Validated JSON Backup Export & Restore */}
      <Card className="border-border bg-card shadow-xs">
        <CardHeader className="border-b border-border/60">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base font-semibold">
                JSON Backup Export &amp; Schema-Validated Restore
              </CardTitle>
              <CardDescription>
                Export custom profiles (including source references), workbench loads,
                scenarios, and settings to JSON or restore cleanly across browsers.
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                onClick={handleDownloadBackup}
                className="min-h-11 sm:min-h-9"
              >
                <Download aria-hidden="true" className="size-4" />
                Export JSON Backup
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4 pt-5">
          {importFeedback ? (
            <Alert
              role="alert"
              className={
                importFeedback.kind === "success"
                  ? "border-emerald-300 bg-emerald-50 text-emerald-950"
                  : "border-rose-300 bg-rose-50 text-rose-950"
              }
            >
              {importFeedback.kind === "success" ? (
                <CheckCircle2 aria-hidden="true" className="size-4 text-emerald-700" />
              ) : (
                <AlertTriangle aria-hidden="true" className="size-4 text-rose-700" />
              )}
              <AlertTitle className="font-semibold">
                {importFeedback.kind === "success"
                  ? "Backup Action Completed"
                  : "Backup Validation Failed"}
              </AlertTitle>
              <AlertDescription className="space-y-1">
                <p>{importFeedback.message}</p>
                {importFeedback.warnings?.map((w, idx) => (
                  <p key={idx} className="text-xs">
                    {w}
                  </p>
                ))}
              </AlertDescription>
            </Alert>
          ) : null}

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="settings-backup-file">Import Backup File (.json)</Label>
              <Input
                id="settings-backup-file"
                type="file"
                accept=".json,application/json"
                onChange={(e) => void handleFileImport(e)}
                className="h-11 cursor-pointer py-2"
              />
              <p className="text-xs text-muted-foreground">
                Every imported aircraft profile and scenario is verified against strict
                Zod schemas before touching active state.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="settings-backup-json">
                Backup JSON Payload (Inspect or Paste)
              </Label>
              <Textarea
                id="settings-backup-json"
                rows={5}
                value={backupJsonInput}
                onChange={(e) => setBackupJsonInput(e.target.value)}
                placeholder='Click "Export JSON Backup" to populate, or paste JSON backup contents here...'
                className="font-mono text-xs"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void handleRestoreFromTextarea()}
                className="min-h-11 sm:min-h-9"
              >
                <Upload aria-hidden="true" className="size-4" />
                Validate &amp; Restore JSON
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
