import type {
  AeroBalanceBackupBundle,
  BackupImportResult,
  PersistedProfilesState,
  PersistedScenariosState,
  PersistedWorkbenchState,
  SimulatorSettings,
  StorageLoadResult,
  StorageSaveResult,
  StorageUsageSummary,
} from "./types";

export interface AeroBalanceRepository {
  loadProfiles: () => Promise<StorageLoadResult<PersistedProfilesState>>;
  saveProfiles: (state: PersistedProfilesState) => Promise<StorageSaveResult>;
  loadWorkbench: () => Promise<StorageLoadResult<PersistedWorkbenchState>>;
  saveWorkbench: (state: PersistedWorkbenchState) => Promise<StorageSaveResult>;
  loadScenarios: () => Promise<StorageLoadResult<PersistedScenariosState>>;
  saveScenarios: (state: PersistedScenariosState) => Promise<StorageSaveResult>;
  loadSettings: () => Promise<StorageLoadResult<SimulatorSettings>>;
  saveSettings: (state: SimulatorSettings) => Promise<StorageSaveResult>;
  exportBackupJson: (snapshot: {
    profiles: PersistedProfilesState;
    workbench: PersistedWorkbenchState;
    scenarios: PersistedScenariosState;
    settings: SimulatorSettings;
    nowIso?: string;
  }) => string;
  parseAndValidateBackupJson: (jsonText: string) => BackupImportResult;
  clearAll: () => Promise<void>;
  getStorageUsageSummary: () => Promise<StorageUsageSummary>;
}

export type { AeroBalanceBackupBundle };
