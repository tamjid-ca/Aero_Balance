import { createDemoAircraftProfile } from "@/domain/aircraft";
import type { LoadingItem } from "@/domain/loading";
import type { AeroBalanceRepository } from "./repository";
import {
  BackupBundleOuterSchema,
  PersistedProfilesEnvelopeSchema,
  PersistedScenariosEnvelopeSchema,
  PersistedSettingsEnvelopeSchema,
  PersistedWorkbenchEnvelopeSchema,
  PersistedWorkbenchStateSchema,
  validateProfileArrayWithQuarantine,
  validateScenarioArrayWithQuarantine,
} from "./schemas";
import {
  createBrowserLocalStorageAdapter,
  type KeyValueStorageAdapter,
} from "./storage-adapter";
import {
  PERSISTENCE_SCHEMA_VERSION,
  STORAGE_KEYS,
  type AeroBalanceBackupBundle,
  type BackupImportResult,
  type PersistedProfilesState,
  type PersistedScenariosState,
  type PersistedWorkbenchState,
  type SimulatorSettings,
  type StorageLoadResult,
  type StorageSaveResult,
  type StorageUsageSummary,
} from "./types";

const EDUCATIONAL_BACKUP_NOTICE =
  "EDUCATIONAL SIMULATOR BACKUP — NOT AN OPERATIONAL FLIGHT RELEASE OR AIRWORTHINESS DOCUMENT.";

function sanitizeItemsForPersistence(items: readonly LoadingItem[]): LoadingItem[] {
  return items.map((item) => ({
    ...item,
    label: item.label.trim() || "Unnamed Load",
    weight:
      typeof item.weight === "number" &&
      Number.isFinite(item.weight) &&
      item.weight >= 0
        ? item.weight
        : 0,
  }));
}

function sanitizeWorkbenchState(
  state: PersistedWorkbenchState
): PersistedWorkbenchState {
  const sanitizedSessions: PersistedWorkbenchState["sessionsByProfile"] = {};
  for (const [profileId, session] of Object.entries(state.sessionsByProfile)) {
    sanitizedSessions[profileId] = {
      items: sanitizeItemsForPersistence(session.items),
      baselineOverride: session.baselineOverride
        ? {
            ...session.baselineOverride,
            emptyWeight:
              Number.isFinite(session.baselineOverride.emptyWeight) &&
              session.baselineOverride.emptyWeight >= 0
                ? session.baselineOverride.emptyWeight
                : 0,
          }
        : null,
    };
  }
  return {
    sessionsByProfile: sanitizedSessions,
    selectedEnvelopeByProfile: { ...state.selectedEnvelopeByProfile },
  };
}

function parseJsonSafely(raw: string): { ok: true; value: unknown } | { ok: false } {
  try {
    return { ok: true, value: JSON.parse(raw) as unknown };
  } catch {
    return { ok: false };
  }
}

export class LocalStorageAeroBalanceRepository implements AeroBalanceRepository {
  constructor(private readonly injectedAdapter?: KeyValueStorageAdapter) {}

  private resolveAdapter(): KeyValueStorageAdapter | null {
    return this.injectedAdapter ?? createBrowserLocalStorageAdapter();
  }

  private writeRaw(key: string, payload: unknown): StorageSaveResult {
    const adapter = this.resolveAdapter();
    if (!adapter) {
      return {
        ok: false,
        error: "Browser local storage is unavailable in this environment.",
      };
    }

    try {
      adapter.setItem(key, JSON.stringify(payload));
      return { ok: true };
    } catch (error) {
      const isQuota =
        error instanceof Error &&
        (error.name === "QuotaExceededError" ||
          error.name === "NS_ERROR_DOM_QUOTA_REACHED");
      return {
        ok: false,
        quotaExceeded: isQuota,
        error: isQuota
          ? "Browser local storage quota exceeded. Export a JSON backup or clear unused data."
          : "Unable to persist data to browser local storage.",
      };
    }
  }

  async loadProfiles(): Promise<StorageLoadResult<PersistedProfilesState>> {
    const adapter = this.resolveAdapter();
    if (!adapter) {
      return { status: "empty" };
    }

    const raw = adapter.getItem(STORAGE_KEYS.profiles);
    if (!raw) {
      return { status: "empty" };
    }

    const parsedJson = parseJsonSafely(raw);
    if (!parsedJson.ok) {
      return {
        status: "corrupted",
        error: "Saved aircraft profiles contain malformed JSON and were reset safely.",
      };
    }

    const envelope = PersistedProfilesEnvelopeSchema.safeParse(parsedJson.value);
    if (!envelope.success) {
      return {
        status: "corrupted",
        error:
          "Saved aircraft profiles use an unsupported schema version or invalid structure.",
      };
    }

    const { valid, warnings } = validateProfileArrayWithQuarantine(
      envelope.data.profiles
    );

    if (valid.length === 0) {
      return {
        status: "corrupted",
        error:
          warnings[0] ??
          "All saved aircraft profiles failed schema validation; restored demo defaults.",
      };
    }

    // Ensure at least one valid profile is active.
    const selectedProfileId = valid.some(
      (p) => p.id === envelope.data.selectedProfileId
    )
      ? envelope.data.selectedProfileId
      : valid[0]!.id;

    return {
      status: "loaded",
      value: {
        profiles: valid,
        selectedProfileId,
      },
      warnings,
    };
  }

  async saveProfiles(state: PersistedProfilesState): Promise<StorageSaveResult> {
    const { valid } = validateProfileArrayWithQuarantine(state.profiles);
    const safeProfiles = valid.length > 0 ? valid : [createDemoAircraftProfile()];
    const selectedProfileId = safeProfiles.some((p) => p.id === state.selectedProfileId)
      ? state.selectedProfileId
      : safeProfiles[0]!.id;

    return this.writeRaw(STORAGE_KEYS.profiles, {
      schemaVersion: PERSISTENCE_SCHEMA_VERSION,
      savedAt: new Date().toISOString(),
      selectedProfileId,
      profiles: safeProfiles,
    });
  }

  async loadWorkbench(): Promise<StorageLoadResult<PersistedWorkbenchState>> {
    const adapter = this.resolveAdapter();
    if (!adapter) {
      return { status: "empty" };
    }

    const raw = adapter.getItem(STORAGE_KEYS.workbench);
    if (!raw) {
      return { status: "empty" };
    }

    const parsedJson = parseJsonSafely(raw);
    if (!parsedJson.ok) {
      return {
        status: "corrupted",
        error: "Saved workbench loading data contains malformed JSON and was cleared.",
      };
    }

    const envelope = PersistedWorkbenchEnvelopeSchema.safeParse(parsedJson.value);
    if (!envelope.success) {
      return {
        status: "corrupted",
        error: "Saved workbench schema is invalid or incompatible.",
      };
    }

    const validated = PersistedWorkbenchStateSchema.safeParse(envelope.data.data);
    if (!validated.success) {
      return {
        status: "corrupted",
        error:
          validated.error.issues[0]?.message ??
          "Saved workbench items failed validation.",
      };
    }

    return {
      status: "loaded",
      value: validated.data,
      warnings: [],
    };
  }

  async saveWorkbench(state: PersistedWorkbenchState): Promise<StorageSaveResult> {
    const sanitized = sanitizeWorkbenchState(state);
    return this.writeRaw(STORAGE_KEYS.workbench, {
      schemaVersion: PERSISTENCE_SCHEMA_VERSION,
      savedAt: new Date().toISOString(),
      data: sanitized,
    });
  }

  async loadScenarios(): Promise<StorageLoadResult<PersistedScenariosState>> {
    const adapter = this.resolveAdapter();
    if (!adapter) {
      return { status: "empty" };
    }

    const raw = adapter.getItem(STORAGE_KEYS.scenarios);
    if (!raw) {
      return { status: "empty" };
    }

    const parsedJson = parseJsonSafely(raw);
    if (!parsedJson.ok) {
      return {
        status: "corrupted",
        error: "Saved scenarios contain malformed JSON and could not be restored.",
      };
    }

    const envelope = PersistedScenariosEnvelopeSchema.safeParse(parsedJson.value);
    if (!envelope.success) {
      return {
        status: "corrupted",
        error: "Saved scenarios use an incompatible or invalid schema.",
      };
    }

    const { valid, warnings } = validateScenarioArrayWithQuarantine(
      envelope.data.scenarios
    );

    if (envelope.data.scenarios.length > 0 && valid.length === 0) {
      return {
        status: "corrupted",
        error:
          warnings[0] ??
          "Saved scenarios failed schema validation and were reset safely.",
      };
    }

    return {
      status: "loaded",
      value: {
        scenarios: valid,
        activeIdByProfile: envelope.data.activeIdByProfile,
        baselineIdByProfile: envelope.data.baselineIdByProfile,
        comparedIdsByProfile: envelope.data.comparedIdsByProfile,
      },
      warnings,
    };
  }

  async saveScenarios(state: PersistedScenariosState): Promise<StorageSaveResult> {
    const sanitizedScenarios = state.scenarios.map((scenario) => ({
      ...scenario,
      items: sanitizeItemsForPersistence(scenario.items),
    }));

    return this.writeRaw(STORAGE_KEYS.scenarios, {
      schemaVersion: PERSISTENCE_SCHEMA_VERSION,
      savedAt: new Date().toISOString(),
      activeIdByProfile: state.activeIdByProfile,
      baselineIdByProfile: state.baselineIdByProfile,
      comparedIdsByProfile: state.comparedIdsByProfile,
      scenarios: sanitizedScenarios,
    });
  }

  async loadSettings(): Promise<StorageLoadResult<SimulatorSettings>> {
    const adapter = this.resolveAdapter();
    if (!adapter) {
      return { status: "empty" };
    }

    const raw = adapter.getItem(STORAGE_KEYS.settings);
    if (!raw) {
      return { status: "empty" };
    }

    const parsedJson = parseJsonSafely(raw);
    if (!parsedJson.ok) {
      return {
        status: "corrupted",
        error: "Saved settings contain malformed JSON; restored defaults.",
      };
    }

    const envelope = PersistedSettingsEnvelopeSchema.safeParse(parsedJson.value);
    if (!envelope.success) {
      return {
        status: "corrupted",
        error: "Saved settings failed schema validation; restored defaults.",
      };
    }

    return {
      status: "loaded",
      value: envelope.data.data,
      warnings: [],
    };
  }

  async saveSettings(state: SimulatorSettings): Promise<StorageSaveResult> {
    return this.writeRaw(STORAGE_KEYS.settings, {
      schemaVersion: PERSISTENCE_SCHEMA_VERSION,
      savedAt: new Date().toISOString(),
      data: state,
    });
  }

  exportBackupJson(snapshot: {
    profiles: PersistedProfilesState;
    workbench: PersistedWorkbenchState;
    scenarios: PersistedScenariosState;
    settings: SimulatorSettings;
    nowIso?: string;
  }): string {
    const bundle: AeroBalanceBackupBundle = {
      schemaVersion: PERSISTENCE_SCHEMA_VERSION,
      exportedAt: snapshot.nowIso ?? new Date().toISOString(),
      application: "AeroBalance",
      educationalNotice: EDUCATIONAL_BACKUP_NOTICE,
      profiles: {
        profiles: snapshot.profiles.profiles,
        selectedProfileId: snapshot.profiles.selectedProfileId,
      },
      workbench: sanitizeWorkbenchState(snapshot.workbench),
      scenarios: {
        ...snapshot.scenarios,
        scenarios: snapshot.scenarios.scenarios.map((s) => ({
          ...s,
          items: sanitizeItemsForPersistence(s.items),
        })),
      },
      settings: snapshot.settings,
    };

    return JSON.stringify(bundle, null, 2);
  }

  parseAndValidateBackupJson(jsonText: string): BackupImportResult {
    const parsedJson = parseJsonSafely(jsonText);
    if (!parsedJson.ok) {
      return { ok: false, error: "Imported backup is not valid JSON." };
    }

    const outer = BackupBundleOuterSchema.safeParse(parsedJson.value);
    if (!outer.success) {
      return {
        ok: false,
        error:
          outer.error.issues[0]?.message ??
          "Backup schema version or structure is invalid.",
      };
    }

    const profilesCheck = validateProfileArrayWithQuarantine(
      outer.data.profiles.profiles
    );
    if (profilesCheck.valid.length === 0) {
      return {
        ok: false,
        error:
          profilesCheck.warnings[0] ??
          "Backup does not contain any valid aircraft profile.",
      };
    }

    const scenariosCheck = validateScenarioArrayWithQuarantine(
      outer.data.scenarios.scenarios
    );

    const selectedProfileId = profilesCheck.valid.some(
      (p) => p.id === outer.data.profiles.selectedProfileId
    )
      ? outer.data.profiles.selectedProfileId
      : profilesCheck.valid[0]!.id;

    return {
      ok: true,
      warnings: [...profilesCheck.warnings, ...scenariosCheck.warnings],
      bundle: {
        schemaVersion: PERSISTENCE_SCHEMA_VERSION,
        exportedAt: outer.data.exportedAt,
        application: "AeroBalance",
        educationalNotice: outer.data.educationalNotice,
        profiles: {
          profiles: profilesCheck.valid,
          selectedProfileId,
        },
        workbench: outer.data.workbench,
        scenarios: {
          scenarios: scenariosCheck.valid,
          activeIdByProfile: outer.data.scenarios.activeIdByProfile,
          baselineIdByProfile: outer.data.scenarios.baselineIdByProfile,
          comparedIdsByProfile: outer.data.scenarios.comparedIdsByProfile,
        },
        settings: outer.data.settings,
      },
    };
  }

  async clearAll(): Promise<void> {
    const adapter = this.resolveAdapter();
    if (!adapter) {
      return;
    }
    adapter.removeItem(STORAGE_KEYS.profiles);
    adapter.removeItem(STORAGE_KEYS.workbench);
    adapter.removeItem(STORAGE_KEYS.scenarios);
    adapter.removeItem(STORAGE_KEYS.settings);
  }

  async getStorageUsageSummary(): Promise<StorageUsageSummary> {
    const adapter = this.resolveAdapter();
    const descriptors: Array<{ key: string; label: string }> = [
      { key: STORAGE_KEYS.profiles, label: "Aircraft Profiles" },
      { key: STORAGE_KEYS.workbench, label: "Active Workbench Sessions" },
      { key: STORAGE_KEYS.scenarios, label: "Saved Loading Scenarios" },
      { key: STORAGE_KEYS.settings, label: "Simulator Settings" },
    ];

    if (!adapter) {
      return {
        storageAvailable: false,
        totalBytes: 0,
        buckets: descriptors.map((d) => ({
          ...d,
          bytes: 0,
          hasData: false,
        })),
      };
    }

    const buckets = descriptors.map((d) => {
      const value = adapter.getItem(d.key);
      const bytes = value ? new Blob([value]).size : 0;
      return {
        ...d,
        bytes,
        hasData: value !== null,
      };
    });

    const totalBytes = buckets.reduce((acc, b) => acc + b.bytes, 0);
    return {
      storageAvailable: adapter.isPersistent,
      totalBytes,
      buckets,
    };
  }
}

let sharedBrowserRepository: LocalStorageAeroBalanceRepository | null = null;

export function getBrowserAeroBalanceRepository(): LocalStorageAeroBalanceRepository {
  if (!sharedBrowserRepository) {
    sharedBrowserRepository = new LocalStorageAeroBalanceRepository();
  }
  return sharedBrowserRepository;
}
