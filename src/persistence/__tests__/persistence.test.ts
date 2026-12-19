import { describe, expect, it } from "vitest";
import {
  createBlankUserProfileTemplate,
  createDemoAircraftProfile,
  type AircraftProfile,
} from "@/domain/aircraft";
import { calculateWeightAndBalance } from "@/domain/calculations";
import { createDemoScenarioPresets } from "@/domain/scenarios";
import {
  DEFAULT_SIMULATOR_SETTINGS,
  LocalStorageAeroBalanceRepository,
  STORAGE_KEYS,
  createMemoryStorageAdapter,
} from "../index";

describe("LocalStorageAeroBalanceRepository", () => {
  it("round-trips profiles, workbench sessions, scenarios, and settings without altering calculation outputs", async () => {
    const adapter = createMemoryStorageAdapter();
    const repo = new LocalStorageAeroBalanceRepository(adapter);

    const demoProfile = createDemoAircraftProfile();
    const userProfile: AircraftProfile = {
      ...createBlankUserProfileTemplate("user-c172-ref"),
      name: "Documented Utility Four-Seat",
      variantOrModel: "U4-180",
      dataRevision: "Rev 2 (POH)",
      datumDescription: "Firewall datum",
      emptyWeight: 1420,
      emptyArm: 39.2,
      weightLimits: { maxTakeoffWeight: 2300 },
      sourceReference: {
        documentTitle: "Approved Section 6 Manual",
        issuingAuthority: "Manufacturer Flight Ops",
        revisionOrDate: "Rev 2",
        pageOrSection: "6-10",
        aircraftModelVariant: "U4-180",
        applicabilityNotes: "Verified weight & balance section",
      },
    };

    const workbenchItems = [
      {
        id: "w-1",
        label: "Pilot",
        category: "seat" as const,
        stationId: "front-seats",
        weight: 185,
        weightUnit: "lb" as const,
        armUnit: "in" as const,
        enabled: true,
      },
    ];

    const scenarios = createDemoScenarioPresets(demoProfile);

    const preSaveCalc = calculateWeightAndBalance(demoProfile, workbenchItems);
    expect(preSaveCalc.status).toBe("valid");

    await repo.saveProfiles({
      profiles: [demoProfile, userProfile],
      selectedProfileId: userProfile.id,
    });
    await repo.saveWorkbench({
      sessionsByProfile: {
        [demoProfile.id]: {
          items: workbenchItems,
          baselineOverride: {
            emptyWeight: 1510,
            emptyInputMode: "arm",
            emptyArm: 40.1,
          },
        },
      },
      selectedEnvelopeByProfile: {
        [demoProfile.id]: "normal-demo",
      },
    });
    await repo.saveScenarios({
      scenarios,
      activeIdByProfile: { [demoProfile.id]: scenarios[1]!.id },
      baselineIdByProfile: { [demoProfile.id]: scenarios[0]!.id },
      comparedIdsByProfile: {
        [demoProfile.id]: scenarios.map((s) => s.id),
      },
    });
    await repo.saveSettings({
      ...DEFAULT_SIMULATOR_SETTINGS,
      weightPrecisionDecimals: 2,
      cgPrecisionDecimals: 3,
    });

    const loadedProfiles = await repo.loadProfiles();
    expect(loadedProfiles.status).toBe("loaded");
    if (loadedProfiles.status !== "loaded") return;
    expect(loadedProfiles.value.profiles).toHaveLength(2);
    expect(loadedProfiles.value.selectedProfileId).toBe(userProfile.id);
    expect(loadedProfiles.value.profiles[1]?.sourceReference?.documentTitle).toBe(
      "Approved Section 6 Manual"
    );

    const loadedWorkbench = await repo.loadWorkbench();
    expect(loadedWorkbench.status).toBe("loaded");
    if (loadedWorkbench.status !== "loaded") return;
    const restoredItems =
      loadedWorkbench.value.sessionsByProfile[demoProfile.id]?.items ?? [];
    const postLoadCalc = calculateWeightAndBalance(demoProfile, restoredItems);
    expect(postLoadCalc).toEqual(preSaveCalc);

    const loadedScenarios = await repo.loadScenarios();
    expect(loadedScenarios.status).toBe("loaded");
    if (loadedScenarios.status !== "loaded") return;
    expect(loadedScenarios.value.scenarios).toHaveLength(3);

    const loadedSettings = await repo.loadSettings();
    expect(loadedSettings.status).toBe("loaded");
    if (loadedSettings.status !== "loaded") return;
    expect(loadedSettings.value.weightPrecisionDecimals).toBe(2);
    expect(loadedSettings.value.cgPrecisionDecimals).toBe(3);

    const usage = await repo.getStorageUsageSummary();
    expect(usage.totalBytes).toBeGreaterThan(0);
    expect(usage.buckets.every((b) => b.hasData)).toBe(true);

    await repo.clearAll();
    expect((await repo.loadProfiles()).status).toBe("empty");
    expect((await repo.loadWorkbench()).status).toBe("empty");
    expect((await repo.loadScenarios()).status).toBe("empty");
    expect((await repo.loadSettings()).status).toBe("empty");
  });

  it("handles empty storage, malformed JSON, and incompatible schema versions safely", async () => {
    const adapter = createMemoryStorageAdapter({
      [STORAGE_KEYS.profiles]: "{not-valid-json",
      [STORAGE_KEYS.workbench]: JSON.stringify({ schemaVersion: 99, data: {} }),
      [STORAGE_KEYS.scenarios]: JSON.stringify({
        schemaVersion: 1,
        savedAt: "2026-12-18T00:00:00.000Z",
        activeIdByProfile: {},
        baselineIdByProfile: {},
        comparedIdsByProfile: {},
        scenarios: [{ id: "bad", name: "" }],
      }),
      [STORAGE_KEYS.settings]: "123",
    });

    const repo = new LocalStorageAeroBalanceRepository(adapter);

    const pRes = await repo.loadProfiles();
    expect(pRes.status).toBe("corrupted");

    const wRes = await repo.loadWorkbench();
    expect(wRes.status).toBe("corrupted");

    const scRes = await repo.loadScenarios();
    expect(scRes.status).toBe("corrupted");

    const stRes = await repo.loadSettings();
    expect(stRes.status).toBe("corrupted");
  });

  it("quarantines invalid records while preserving valid aircraft profiles", async () => {
    const demo = createDemoAircraftProfile();
    const tamperedUserProfile = {
      ...createBlankUserProfileTemplate("bad-user"),
      name: "Unverified Aircraft",
      variantOrModel: "X1",
      dataRevision: "Rev 1",
      datumDescription: "Nose",
      emptyWeight: 1000,
      emptyArm: 10,
      weightLimits: { maxTakeoffWeight: 2000 },
      sourceReference: undefined,
    };

    const adapter = createMemoryStorageAdapter({
      [STORAGE_KEYS.profiles]: JSON.stringify({
        schemaVersion: 1,
        savedAt: "2026-12-18T00:00:00.000Z",
        selectedProfileId: "bad-user",
        profiles: [demo, tamperedUserProfile],
      }),
    });

    const repo = new LocalStorageAeroBalanceRepository(adapter);
    const result = await repo.loadProfiles();

    expect(result.status).toBe("loaded");
    if (result.status !== "loaded") return;

    expect(result.value.profiles).toHaveLength(1);
    expect(result.value.profiles[0]?.id).toBe(demo.id);
    expect(result.value.selectedProfileId).toBe(demo.id);
    expect(result.warnings.length).toBeGreaterThanOrEqual(1);
  });

  it("sanitizes transient non-finite item weights during save and catches storage quota errors", async () => {
    const adapter = createMemoryStorageAdapter();
    const repo = new LocalStorageAeroBalanceRepository(adapter);

    const saveRes = await repo.saveWorkbench({
      sessionsByProfile: {
        "demo-aerotrainer-at400": {
          items: [
            {
              id: "tmp-1",
              label: "Temp Load",
              category: "cargo",
              stationId: "nose-bay",
              weight: Number.NaN,
              weightUnit: "lb",
              armUnit: "in",
              enabled: true,
            },
          ],
          baselineOverride: null,
        },
      },
      selectedEnvelopeByProfile: {},
    });
    expect(saveRes.ok).toBe(true);

    const reloaded = await repo.loadWorkbench();
    expect(reloaded.status).toBe("loaded");
    if (reloaded.status !== "loaded") return;
    expect(
      reloaded.value.sessionsByProfile["demo-aerotrainer-at400"]?.items[0]?.weight
    ).toBe(0);

    const quotaFailingAdapter = {
      isPersistent: true,
      getItem: () => null,
      removeItem: () => {},
      setItem: () => {
        const err = new Error("Storage full");
        err.name = "QuotaExceededError";
        throw err;
      },
    };
    const fullRepo = new LocalStorageAeroBalanceRepository(quotaFailingAdapter);
    const failSave = await fullRepo.saveSettings(DEFAULT_SIMULATOR_SETTINGS);
    expect(failSave.ok).toBe(false);
    if (!failSave.ok) {
      expect(failSave.quotaExceeded).toBe(true);
    }
  });

  it("exports and validates full JSON backups while rejecting malformed imports", () => {
    const repo = new LocalStorageAeroBalanceRepository(createMemoryStorageAdapter());
    const demo = createDemoAircraftProfile();
    const scenarios = createDemoScenarioPresets(demo);

    const json = repo.exportBackupJson({
      profiles: { profiles: [demo], selectedProfileId: demo.id },
      workbench: { sessionsByProfile: {}, selectedEnvelopeByProfile: {} },
      scenarios: {
        scenarios,
        activeIdByProfile: {},
        baselineIdByProfile: {},
        comparedIdsByProfile: {},
      },
      settings: DEFAULT_SIMULATOR_SETTINGS,
      nowIso: "2026-12-18T12:00:00.000Z",
    });

    const parsed = repo.parseAndValidateBackupJson(json);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.bundle.profiles.profiles).toHaveLength(1);
    expect(parsed.bundle.scenarios.scenarios).toHaveLength(3);
    expect(parsed.bundle.educationalNotice).toMatch(/NOT AN OPERATIONAL/i);

    const malformed = repo.parseAndValidateBackupJson("{bad json");
    expect(malformed.ok).toBe(false);

    const wrongVersion = repo.parseAndValidateBackupJson(
      json.replace('"schemaVersion": 1', '"schemaVersion": 2')
    );
    expect(wrongVersion.ok).toBe(false);
  });

  it("saves and restores metric unit preference and global precision settings cleanly", async () => {
    const adapter = createMemoryStorageAdapter();
    const repo = new LocalStorageAeroBalanceRepository(adapter);

    const metricSettings = {
      ...DEFAULT_SIMULATOR_SETTINGS,
      unitSystem: "metric_kg_mm" as const,
      weightPrecisionDecimals: 2 as const,
      cgPrecisionDecimals: 3 as const,
      showZeroFuelOnEnvelope: false,
    };

    const saved = await repo.saveSettings(metricSettings);
    expect(saved.ok).toBe(true);

    const loaded = await repo.loadSettings();
    expect(loaded.status).toBe("loaded");
    if (loaded.status !== "loaded") return;

    expect(loaded.value).toEqual(metricSettings);
  });
});
