import type { AircraftProfile } from "@/domain/aircraft";
import type { LoadingItem } from "@/domain/loading";
import type { LoadingScenario, ScenarioBaselineOverride } from "@/domain/scenarios";

export const PERSISTENCE_SCHEMA_VERSION = 1 as const;

export const STORAGE_KEYS = {
  profiles: "aerobalance.v1.profiles",
  workbench: "aerobalance.v1.workbench",
  scenarios: "aerobalance.v1.scenarios",
  settings: "aerobalance.v1.settings",
} as const;

export type UnitSystemPreference = "imperial_lb_in" | "metric_kg_mm";

export interface SimulatorSettings {
  unitSystem: UnitSystemPreference;
  weightPrecisionDecimals: 0 | 1 | 2;
  cgPrecisionDecimals: 1 | 2 | 3;
  showZeroFuelOnEnvelope: boolean;
  confirmBeforeClearingStorage: boolean;
}

export const DEFAULT_SIMULATOR_SETTINGS: SimulatorSettings = {
  unitSystem: "imperial_lb_in",
  weightPrecisionDecimals: 1,
  cgPrecisionDecimals: 2,
  showZeroFuelOnEnvelope: true,
  confirmBeforeClearingStorage: true,
};

export interface PersistedProfilesState {
  profiles: AircraftProfile[];
  selectedProfileId: string;
}

export interface PersistedWorkbenchSession {
  items: LoadingItem[];
  baselineOverride: ScenarioBaselineOverride | null;
}

export interface PersistedWorkbenchState {
  sessionsByProfile: Record<string, PersistedWorkbenchSession>;
  selectedEnvelopeByProfile: Record<string, string>;
}

export interface PersistedScenariosState {
  scenarios: LoadingScenario[];
  activeIdByProfile: Record<string, string>;
  baselineIdByProfile: Record<string, string>;
  comparedIdsByProfile: Record<string, string[]>;
}

export interface AeroBalanceBackupBundle {
  schemaVersion: typeof PERSISTENCE_SCHEMA_VERSION;
  exportedAt: string;
  application: "AeroBalance";
  educationalNotice: string;
  profiles: PersistedProfilesState;
  workbench: PersistedWorkbenchState;
  scenarios: PersistedScenariosState;
  settings: SimulatorSettings;
}

export type StorageLoadResult<T> =
  | { status: "empty" }
  | { status: "loaded"; value: T; warnings: string[] }
  | { status: "corrupted"; error: string };

export type StorageSaveResult =
  { ok: true } | { ok: false; error: string; quotaExceeded?: boolean };

export type BackupImportResult =
  | { ok: true; bundle: AeroBalanceBackupBundle; warnings: string[] }
  | { ok: false; error: string };

export interface StorageBucketUsage {
  key: string;
  label: string;
  bytes: number;
  hasData: boolean;
}

export interface StorageUsageSummary {
  storageAvailable: boolean;
  totalBytes: number;
  buckets: StorageBucketUsage[];
}
