"use client";

import * as React from "react";
import type { MeasurementUnits } from "@/domain/aircraft";
import { resolveDisplayUnits } from "@/domain/calculations";
import {
  DEFAULT_SIMULATOR_SETTINGS,
  getBrowserAeroBalanceRepository,
  type AeroBalanceRepository,
  type BackupImportResult,
  type SimulatorSettings,
  type StorageUsageSummary,
} from "@/persistence";
import { useAircraftProfiles } from "./aircraft-profile-provider";
import { useLoadingState } from "./loading-state-provider";
import { useScenarios } from "./scenario-provider";

interface SettingsContextValue {
  settings: SimulatorSettings;
  isHydrated: boolean;
  allPersistenceNotices: string[];
  lastSaveError: string | null;
  usageSummary: StorageUsageSummary | null;
  updateSettings: (patch: Partial<SimulatorSettings>) => void;
  refreshStorageSummary: () => Promise<void>;
  exportWorkspaceBackupJson: () => string;
  importWorkspaceBackupJson: (rawJson: string) => Promise<BackupImportResult>;
  clearAllSavedData: () => Promise<void>;
}

const SettingsContext = React.createContext<SettingsContextValue | null>(null);

export function SettingsProvider({
  children,
  repository,
}: {
  children: React.ReactNode;
  repository?: AeroBalanceRepository;
}) {
  const {
    profiles,
    selectedProfileId,
    persistenceNotices: profileNotices,
    replacePersistedProfiles,
    resetProfilesAfterStorageClear,
  } = useAircraftProfiles();
  const {
    sessionsByProfile,
    selectedEnvelopeByProfile,
    persistenceNotices: workbenchNotices,
    replacePersistedWorkbench,
    resetWorkbenchAfterStorageClear,
  } = useLoadingState();
  const {
    scenarios,
    activeIdByProfile,
    baselineIdByProfile,
    comparedIdsByProfile,
    persistenceNotices: scenarioNotices,
    replacePersistedScenarios,
    resetScenariosAfterStorageClear,
  } = useScenarios();

  const resolvedRepo = React.useMemo(
    () => repository ?? getBrowserAeroBalanceRepository(),
    [repository]
  );

  const [settings, setSettings] = React.useState<SimulatorSettings>(
    DEFAULT_SIMULATOR_SETTINGS
  );
  const [isHydrated, setIsHydrated] = React.useState(false);
  const [settingsNotices, setSettingsNotices] = React.useState<string[]>([]);
  const [lastSaveError, setLastSaveError] = React.useState<string | null>(null);
  const [usageSummary, setUsageSummary] = React.useState<StorageUsageSummary | null>(
    null
  );
  const hasUserMutatedRef = React.useRef(false);

  const refreshStorageSummary = React.useCallback(async () => {
    const summary = await resolvedRepo.getStorageUsageSummary();
    setUsageSummary(summary);
  }, [resolvedRepo]);

  React.useEffect(() => {
    let cancelled = false;
    void resolvedRepo.loadSettings().then((res) => {
      if (cancelled) return;
      if (res.status === "loaded" && !hasUserMutatedRef.current) {
        setSettings(res.value);
        setSettingsNotices(res.warnings);
      } else if (res.status === "corrupted") {
        setSettingsNotices([res.error]);
      }
      setIsHydrated(true);
      void resolvedRepo.getStorageUsageSummary().then((summary) => {
        if (!cancelled) {
          setUsageSummary(summary);
        }
      });
    });
    return () => {
      cancelled = true;
    };
  }, [resolvedRepo]);

  React.useEffect(() => {
    if (!hasUserMutatedRef.current) {
      return;
    }
    void resolvedRepo.saveSettings(settings).then((res) => {
      if (!res.ok) {
        setLastSaveError(res.error);
      } else {
        setLastSaveError(null);
      }
      void refreshStorageSummary();
    });
  }, [settings, resolvedRepo, refreshStorageSummary]);

  const updateSettings = React.useCallback((patch: Partial<SimulatorSettings>) => {
    hasUserMutatedRef.current = true;
    setSettingsNotices([]);
    setSettings((prev) => ({
      ...prev,
      ...patch,
    }));
  }, []);

  const exportWorkspaceBackupJson = React.useCallback(
    () =>
      resolvedRepo.exportBackupJson({
        profiles: { profiles, selectedProfileId },
        workbench: { sessionsByProfile, selectedEnvelopeByProfile },
        scenarios: {
          scenarios,
          activeIdByProfile,
          baselineIdByProfile,
          comparedIdsByProfile,
        },
        settings,
      }),
    [
      resolvedRepo,
      profiles,
      selectedProfileId,
      sessionsByProfile,
      selectedEnvelopeByProfile,
      scenarios,
      activeIdByProfile,
      baselineIdByProfile,
      comparedIdsByProfile,
      settings,
    ]
  );

  const importWorkspaceBackupJson = React.useCallback(
    async (rawJson: string): Promise<BackupImportResult> => {
      const parsed = resolvedRepo.parseAndValidateBackupJson(rawJson);
      if (!parsed.ok) {
        return parsed;
      }

      hasUserMutatedRef.current = true;
      setSettingsNotices(parsed.warnings);
      setSettings(parsed.bundle.settings);
      replacePersistedProfiles(parsed.bundle.profiles);
      replacePersistedWorkbench(parsed.bundle.workbench);
      replacePersistedScenarios(parsed.bundle.scenarios);

      const saveResults = await Promise.all([
        resolvedRepo.saveProfiles(parsed.bundle.profiles),
        resolvedRepo.saveWorkbench(parsed.bundle.workbench),
        resolvedRepo.saveScenarios(parsed.bundle.scenarios),
        resolvedRepo.saveSettings(parsed.bundle.settings),
      ]);

      const firstErr = saveResults.find((r) => !r.ok);
      setLastSaveError(firstErr && !firstErr.ok ? firstErr.error : null);
      await refreshStorageSummary();
      return parsed;
    },
    [
      resolvedRepo,
      replacePersistedProfiles,
      replacePersistedWorkbench,
      replacePersistedScenarios,
      refreshStorageSummary,
    ]
  );

  const clearAllSavedData = React.useCallback(async () => {
    await resolvedRepo.clearAll();
    hasUserMutatedRef.current = false;
    setSettingsNotices([]);
    setLastSaveError(null);
    setSettings(DEFAULT_SIMULATOR_SETTINGS);
    resetProfilesAfterStorageClear();
    resetWorkbenchAfterStorageClear();
    resetScenariosAfterStorageClear();
    await refreshStorageSummary();
  }, [
    resolvedRepo,
    resetProfilesAfterStorageClear,
    resetWorkbenchAfterStorageClear,
    resetScenariosAfterStorageClear,
    refreshStorageSummary,
  ]);

  const allPersistenceNotices = React.useMemo(
    () => [
      ...profileNotices,
      ...workbenchNotices,
      ...scenarioNotices,
      ...settingsNotices,
    ],
    [profileNotices, workbenchNotices, scenarioNotices, settingsNotices]
  );

  const value = React.useMemo<SettingsContextValue>(
    () => ({
      settings,
      isHydrated,
      allPersistenceNotices,
      lastSaveError,
      usageSummary,
      updateSettings,
      refreshStorageSummary,
      exportWorkspaceBackupJson,
      importWorkspaceBackupJson,
      clearAllSavedData,
    }),
    [
      settings,
      isHydrated,
      allPersistenceNotices,
      lastSaveError,
      usageSummary,
      updateSettings,
      refreshStorageSummary,
      exportWorkspaceBackupJson,
      importWorkspaceBackupJson,
      clearAllSavedData,
    ]
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useOptionalSettings(): SettingsContextValue | null {
  return React.useContext(SettingsContext);
}

export interface DisplayPreferences {
  unitSystem: SimulatorSettings["unitSystem"];
  displayUnits: MeasurementUnits;
  weightPrecisionDecimals: SimulatorSettings["weightPrecisionDecimals"];
  cgPrecisionDecimals: SimulatorSettings["cgPrecisionDecimals"];
  momentDecimals: number;
  showZeroFuelOnEnvelope: boolean;
}

/**
 * Returns global display preferences with a safe fallback when components
 * are rendered standalone in unit/integration tests without SettingsProvider.
 */
export function useDisplayPreferences(): DisplayPreferences {
  const ctx = React.useContext(SettingsContext);
  const effective = ctx?.settings ?? DEFAULT_SIMULATOR_SETTINGS;

  return React.useMemo(
    () => ({
      unitSystem: effective.unitSystem,
      displayUnits: resolveDisplayUnits(effective.unitSystem),
      weightPrecisionDecimals: effective.weightPrecisionDecimals,
      cgPrecisionDecimals: effective.cgPrecisionDecimals,
      momentDecimals: effective.weightPrecisionDecimals === 2 ? 1 : 0,
      showZeroFuelOnEnvelope: effective.showZeroFuelOnEnvelope,
    }),
    [effective]
  );
}

export function useSettings(): SettingsContextValue {
  const ctx = React.useContext(SettingsContext);
  if (!ctx) {
    throw new Error("useSettings must be used inside SettingsProvider.");
  }
  return ctx;
}
