"use client";

import * as React from "react";
import type { LoadingItem } from "@/domain/loading";
import {
  addScenarioItem,
  compareScenarios,
  createDemoScenarioPresets,
  createScenario,
  duplicateScenario,
  evaluateScenarioSnapshot,
  removeScenarioItem,
  toggleScenarioItem,
  updateScenario,
  updateScenarioItem,
  type LoadingScenario,
  type ScenarioComparisonResult,
  type ScenarioEvaluationSnapshot,
  type UpdateScenarioPatch,
} from "@/domain/scenarios";
import {
  getBrowserAeroBalanceRepository,
  type AeroBalanceRepository,
  type PersistedScenariosState,
} from "@/persistence";
import { useAircraftProfiles } from "./aircraft-profile-provider";
import { useLoadingState } from "./loading-state-provider";

interface ScenarioContextValue {
  scenarios: LoadingScenario[];
  scenariosForSelectedProfile: LoadingScenario[];
  snapshotsById: Record<string, ScenarioEvaluationSnapshot>;
  activeScenarioId: string | null;
  activeScenario: LoadingScenario | undefined;
  baselineScenarioId: string | null;
  comparedScenarioIds: string[];
  comparisonResult: ScenarioComparisonResult | null;
  setActiveScenarioId: (scenarioId: string) => void;
  setBaselineScenarioId: (scenarioId: string) => void;
  toggleComparedScenario: (scenarioId: string, included?: boolean) => void;
  captureWorkbenchAsScenario: (
    name?: string,
    description?: string
  ) => LoadingScenario | null;
  createBlankScenario: (name?: string, description?: string) => LoadingScenario | null;
  duplicateScenarioById: (scenarioId: string) => LoadingScenario | null;
  patchScenario: (scenarioId: string, patch: UpdateScenarioPatch) => void;
  addItemToScenario: (scenarioId: string, item: Omit<LoadingItem, "id">) => void;
  updateItemInScenario: (
    scenarioId: string,
    itemId: string,
    patch: Partial<Omit<LoadingItem, "id">>
  ) => void;
  removeItemFromScenario: (scenarioId: string, itemId: string) => void;
  toggleItemInScenario: (scenarioId: string, itemId: string, enabled?: boolean) => void;
  deleteScenarioById: (scenarioId: string) => void;
  loadScenarioIntoWorkbench: (scenarioId: string) => boolean;
  resetDemoScenarioPresets: () => void;
  activeIdByProfile: Record<string, string>;
  baselineIdByProfile: Record<string, string>;
  comparedIdsByProfile: Record<string, string[]>;
  persistenceNotices: string[];
  replacePersistedScenarios: (state: PersistedScenariosState) => void;
  resetScenariosAfterStorageClear: () => void;
}

const ScenarioContext = React.createContext<ScenarioContextValue | null>(null);

function makeScenarioId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 6)}`;
}

export function ScenarioProvider({
  children,
  repository,
}: {
  children: React.ReactNode;
  repository?: AeroBalanceRepository;
}) {
  const { profiles, selectedProfile, selectedProfileId, selectProfile } =
    useAircraftProfiles();
  const {
    activeItems,
    baselineOverride,
    selectedEnvelopeId,
    loadConfigurationForProfile,
  } = useLoadingState();
  const resolvedRepo = React.useMemo(
    () => repository ?? getBrowserAeroBalanceRepository(),
    [repository]
  );

  const [scenarios, setScenarios] = React.useState<LoadingScenario[]>(() => {
    const demo = profiles.find((p) => p.id === "demo-aerotrainer-at400");
    return demo ? createDemoScenarioPresets(demo) : [];
  });

  const [activeIdByProfile, setActiveIdByProfile] = React.useState<
    Record<string, string>
  >({});
  const [baselineIdByProfile, setBaselineIdByProfile] = React.useState<
    Record<string, string>
  >({});
  const [comparedIdsByProfile, setComparedIdsByProfile] = React.useState<
    Record<string, string[]>
  >({});
  const [persistenceNotices, setPersistenceNotices] = React.useState<string[]>([]);
  const hasUserMutatedRef = React.useRef(false);

  React.useEffect(() => {
    let cancelled = false;
    void resolvedRepo.loadScenarios().then((res) => {
      if (cancelled) return;
      if (res.status === "loaded" && !hasUserMutatedRef.current) {
        setScenarios(res.value.scenarios);
        setActiveIdByProfile(res.value.activeIdByProfile);
        setBaselineIdByProfile(res.value.baselineIdByProfile);
        setComparedIdsByProfile(res.value.comparedIdsByProfile);
        setPersistenceNotices(res.warnings);
      } else if (res.status === "corrupted") {
        setPersistenceNotices([res.error]);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [resolvedRepo]);

  React.useEffect(() => {
    if (!hasUserMutatedRef.current) {
      return;
    }
    void resolvedRepo.saveScenarios({
      scenarios,
      activeIdByProfile,
      baselineIdByProfile,
      comparedIdsByProfile,
    });
  }, [
    scenarios,
    activeIdByProfile,
    baselineIdByProfile,
    comparedIdsByProfile,
    resolvedRepo,
  ]);

  const scenariosForSelectedProfile = React.useMemo(
    () =>
      scenarios.filter((scenario) => scenario.aircraftProfileId === selectedProfileId),
    [scenarios, selectedProfileId]
  );

  const activeScenarioId = React.useMemo(() => {
    const chosen = activeIdByProfile[selectedProfileId];
    if (chosen && scenariosForSelectedProfile.some((s) => s.id === chosen)) {
      return chosen;
    }
    return scenariosForSelectedProfile[0]?.id ?? null;
  }, [activeIdByProfile, selectedProfileId, scenariosForSelectedProfile]);

  const activeScenario = React.useMemo(
    () => scenarios.find((s) => s.id === activeScenarioId),
    [scenarios, activeScenarioId]
  );

  const baselineScenarioId = React.useMemo(() => {
    const chosen = baselineIdByProfile[selectedProfileId];
    if (chosen && scenariosForSelectedProfile.some((s) => s.id === chosen)) {
      return chosen;
    }
    return scenariosForSelectedProfile[0]?.id ?? null;
  }, [baselineIdByProfile, selectedProfileId, scenariosForSelectedProfile]);

  const comparedScenarioIds = React.useMemo(() => {
    const allValidIds = new Set(scenarios.map((s) => s.id));
    const stored = comparedIdsByProfile[selectedProfileId];
    if (stored) {
      return stored.filter((id) => allValidIds.has(id));
    }
    // By default compare up to the first 3 scenarios for the selected aircraft.
    return scenariosForSelectedProfile.slice(0, 3).map((s) => s.id);
  }, [comparedIdsByProfile, scenarios, scenariosForSelectedProfile, selectedProfileId]);

  const snapshotsById = React.useMemo<
    Record<string, ScenarioEvaluationSnapshot>
  >(() => {
    const profileMap = new Map(profiles.map((p) => [p.id, p]));
    const out: Record<string, ScenarioEvaluationSnapshot> = {};
    for (const scenario of scenarios) {
      out[scenario.id] = evaluateScenarioSnapshot(
        scenario,
        profileMap.get(scenario.aircraftProfileId)
      );
    }
    return out;
  }, [profiles, scenarios]);

  const comparisonResult = React.useMemo<ScenarioComparisonResult | null>(() => {
    const baselineScenario = scenarios.find((s) => s.id === baselineScenarioId);
    if (!baselineScenario) {
      return null;
    }
    const comparedSet = new Set(comparedScenarioIds);
    // Ensure baseline always appears first in comparison columns for clear delta reading.
    const orderedTargets = [
      baselineScenario,
      ...scenarios.filter((s) => s.id !== baselineScenario.id && comparedSet.has(s.id)),
    ];
    return compareScenarios(baselineScenario, orderedTargets, profiles);
  }, [baselineScenarioId, comparedScenarioIds, profiles, scenarios]);

  const setActiveScenarioId = React.useCallback(
    (scenarioId: string) => {
      const target = scenarios.find((s) => s.id === scenarioId);
      const bucket = target?.aircraftProfileId ?? selectedProfileId;
      if (!bucket) return;
      setActiveIdByProfile((prev) => ({ ...prev, [bucket]: scenarioId }));
    },
    [scenarios, selectedProfileId]
  );

  const setBaselineScenarioId = React.useCallback(
    (scenarioId: string) => {
      if (!selectedProfileId) return;
      hasUserMutatedRef.current = true;
      setBaselineIdByProfile((prev) => ({
        ...prev,
        [selectedProfileId]: scenarioId,
      }));
      setComparedIdsByProfile((prev) => {
        const current =
          prev[selectedProfileId] ??
          scenariosForSelectedProfile.slice(0, 3).map((s) => s.id);
        if (current.includes(scenarioId)) {
          return prev;
        }
        return {
          ...prev,
          [selectedProfileId]: [scenarioId, ...current],
        };
      });
    },
    [scenariosForSelectedProfile, selectedProfileId]
  );

  const toggleComparedScenario = React.useCallback(
    (scenarioId: string, included?: boolean) => {
      if (!selectedProfileId) return;
      hasUserMutatedRef.current = true;
      setComparedIdsByProfile((prev) => {
        const baseList =
          prev[selectedProfileId] ??
          scenariosForSelectedProfile.slice(0, 3).map((s) => s.id);
        const exists = baseList.includes(scenarioId);
        const nextInclude = included !== undefined ? included : !exists;
        if (nextInclude && !exists) {
          return { ...prev, [selectedProfileId]: [...baseList, scenarioId] };
        }
        if (!nextInclude && exists) {
          return {
            ...prev,
            [selectedProfileId]: baseList.filter((id) => id !== scenarioId),
          };
        }
        return prev;
      });
    },
    [scenariosForSelectedProfile, selectedProfileId]
  );

  const registerAndFocusScenario = React.useCallback(
    (created: LoadingScenario) => {
      hasUserMutatedRef.current = true;
      setPersistenceNotices([]);
      setScenarios((prev) => [...prev, created]);
      setActiveIdByProfile((prev) => ({
        ...prev,
        [created.aircraftProfileId]: created.id,
      }));
      setComparedIdsByProfile((prev) => {
        const current =
          prev[created.aircraftProfileId] ??
          scenariosForSelectedProfile.slice(0, 3).map((s) => s.id);
        return {
          ...prev,
          [created.aircraftProfileId]: current.includes(created.id)
            ? current
            : [...current, created.id],
        };
      });
    },
    [scenariosForSelectedProfile]
  );

  const captureWorkbenchAsScenario = React.useCallback(
    (name?: string, description?: string): LoadingScenario | null => {
      if (!selectedProfile) {
        return null;
      }
      const nextCount = scenariosForSelectedProfile.length + 1;
      const created = createScenario({
        id: makeScenarioId("scen-cap"),
        name: name?.trim() || `Workbench Snapshot #${nextCount}`,
        description:
          description?.trim() ||
          `Captured from active calculator & simulator workbench for ${selectedProfile.name}.`,
        aircraftProfileId: selectedProfile.id,
        selectedEnvelopeId,
        baselineOverride,
        items: activeItems,
        isDemoPreset: false,
      });
      registerAndFocusScenario(created);
      return created;
    },
    [
      activeItems,
      baselineOverride,
      registerAndFocusScenario,
      scenariosForSelectedProfile.length,
      selectedEnvelopeId,
      selectedProfile,
    ]
  );

  const createBlankScenario = React.useCallback(
    (name?: string, description?: string): LoadingScenario | null => {
      if (!selectedProfile) {
        return null;
      }
      const nextCount = scenariosForSelectedProfile.length + 1;
      const created = createScenario({
        id: makeScenarioId("scen-new"),
        name: name?.trim() || `Custom Loading Scenario #${nextCount}`,
        description: description?.trim() || undefined,
        aircraftProfileId: selectedProfile.id,
        selectedEnvelopeId: selectedProfile.cgEnvelopes[0]?.id,
        baselineOverride: null,
        profileForDefaults: selectedProfile,
        isDemoPreset: false,
      });
      registerAndFocusScenario(created);
      return created;
    },
    [registerAndFocusScenario, scenariosForSelectedProfile.length, selectedProfile]
  );

  const duplicateScenarioById = React.useCallback(
    (scenarioId: string): LoadingScenario | null => {
      const source = scenarios.find((s) => s.id === scenarioId);
      if (!source) {
        return null;
      }
      const copy = duplicateScenario(source, {
        newId: makeScenarioId("scen-copy"),
      });
      registerAndFocusScenario(copy);
      return copy;
    },
    [registerAndFocusScenario, scenarios]
  );

  const patchScenario = React.useCallback(
    (scenarioId: string, patch: UpdateScenarioPatch) => {
      hasUserMutatedRef.current = true;
      setPersistenceNotices([]);
      setScenarios((prev) =>
        prev.map((s) => (s.id === scenarioId ? updateScenario(s, patch) : s))
      );
    },
    []
  );

  const addItemToScenario = React.useCallback(
    (scenarioId: string, itemInput: Omit<LoadingItem, "id">) => {
      hasUserMutatedRef.current = true;
      setPersistenceNotices([]);
      const uniqueItem: LoadingItem = {
        ...itemInput,
        id: makeScenarioId("sitem"),
      };
      setScenarios((prev) =>
        prev.map((s) => (s.id === scenarioId ? addScenarioItem(s, uniqueItem) : s))
      );
    },
    []
  );

  const updateItemInScenario = React.useCallback(
    (scenarioId: string, itemId: string, patch: Partial<Omit<LoadingItem, "id">>) => {
      hasUserMutatedRef.current = true;
      setPersistenceNotices([]);
      setScenarios((prev) =>
        prev.map((s) =>
          s.id === scenarioId ? updateScenarioItem(s, itemId, patch) : s
        )
      );
    },
    []
  );

  const removeItemFromScenario = React.useCallback(
    (scenarioId: string, itemId: string) => {
      hasUserMutatedRef.current = true;
      setPersistenceNotices([]);
      setScenarios((prev) =>
        prev.map((s) => (s.id === scenarioId ? removeScenarioItem(s, itemId) : s))
      );
    },
    []
  );

  const toggleItemInScenario = React.useCallback(
    (scenarioId: string, itemId: string, enabled?: boolean) => {
      hasUserMutatedRef.current = true;
      setPersistenceNotices([]);
      setScenarios((prev) =>
        prev.map((s) =>
          s.id === scenarioId ? toggleScenarioItem(s, itemId, enabled) : s
        )
      );
    },
    []
  );

  const deleteScenarioById = React.useCallback((scenarioId: string) => {
    hasUserMutatedRef.current = true;
    setPersistenceNotices([]);
    setScenarios((prev) => prev.filter((s) => s.id !== scenarioId));
  }, []);

  const loadScenarioIntoWorkbench = React.useCallback(
    (scenarioId: string): boolean => {
      const scenario = scenarios.find((s) => s.id === scenarioId);
      if (!scenario) {
        return false;
      }
      const targetProfile = profiles.find((p) => p.id === scenario.aircraftProfileId);
      if (!targetProfile) {
        return false;
      }
      loadConfigurationForProfile(targetProfile.id, {
        items: scenario.items,
        baselineOverride: scenario.baselineOverride,
        selectedEnvelopeId: scenario.selectedEnvelopeId,
      });
      selectProfile(targetProfile.id);
      return true;
    },
    [loadConfigurationForProfile, profiles, scenarios, selectProfile]
  );

  const resetDemoScenarioPresets = React.useCallback(() => {
    const demo = profiles.find((p) => p.id === "demo-aerotrainer-at400");
    if (!demo) {
      return;
    }
    hasUserMutatedRef.current = true;
    setPersistenceNotices([]);
    const presets = createDemoScenarioPresets(demo);
    setScenarios((prev) => [
      ...prev.filter((s) => s.aircraftProfileId !== demo.id),
      ...presets,
    ]);
    setBaselineIdByProfile((prev) => ({
      ...prev,
      [demo.id]: presets[0]?.id ?? "",
    }));
    setActiveIdByProfile((prev) => ({
      ...prev,
      [demo.id]: presets[0]?.id ?? "",
    }));
    setComparedIdsByProfile((prev) => ({
      ...prev,
      [demo.id]: presets.map((p) => p.id),
    }));
  }, [profiles]);

  const replacePersistedScenarios = React.useCallback(
    (state: PersistedScenariosState) => {
      hasUserMutatedRef.current = true;
      setPersistenceNotices([]);
      setScenarios(state.scenarios);
      setActiveIdByProfile(state.activeIdByProfile);
      setBaselineIdByProfile(state.baselineIdByProfile);
      setComparedIdsByProfile(state.comparedIdsByProfile);
    },
    []
  );

  const resetScenariosAfterStorageClear = React.useCallback(() => {
    hasUserMutatedRef.current = false;
    setPersistenceNotices([]);
    const demo = profiles.find((p) => p.id === "demo-aerotrainer-at400");
    setScenarios(demo ? createDemoScenarioPresets(demo) : []);
    setActiveIdByProfile({});
    setBaselineIdByProfile({});
    setComparedIdsByProfile({});
  }, [profiles]);

  const value = React.useMemo<ScenarioContextValue>(
    () => ({
      scenarios,
      scenariosForSelectedProfile,
      snapshotsById,
      activeScenarioId,
      activeScenario,
      baselineScenarioId,
      comparedScenarioIds,
      comparisonResult,
      setActiveScenarioId,
      setBaselineScenarioId,
      toggleComparedScenario,
      captureWorkbenchAsScenario,
      createBlankScenario,
      duplicateScenarioById,
      patchScenario,
      addItemToScenario,
      updateItemInScenario,
      removeItemFromScenario,
      toggleItemInScenario,
      deleteScenarioById,
      loadScenarioIntoWorkbench,
      resetDemoScenarioPresets,
      activeIdByProfile,
      baselineIdByProfile,
      comparedIdsByProfile,
      persistenceNotices,
      replacePersistedScenarios,
      resetScenariosAfterStorageClear,
    }),
    [
      scenarios,
      scenariosForSelectedProfile,
      snapshotsById,
      activeScenarioId,
      activeScenario,
      baselineScenarioId,
      comparedScenarioIds,
      comparisonResult,
      setActiveScenarioId,
      setBaselineScenarioId,
      toggleComparedScenario,
      captureWorkbenchAsScenario,
      createBlankScenario,
      duplicateScenarioById,
      patchScenario,
      addItemToScenario,
      updateItemInScenario,
      removeItemFromScenario,
      toggleItemInScenario,
      deleteScenarioById,
      loadScenarioIntoWorkbench,
      resetDemoScenarioPresets,
      activeIdByProfile,
      baselineIdByProfile,
      comparedIdsByProfile,
      persistenceNotices,
      replacePersistedScenarios,
      resetScenariosAfterStorageClear,
    ]
  );

  return <ScenarioContext.Provider value={value}>{children}</ScenarioContext.Provider>;
}

export function useScenarios(): ScenarioContextValue {
  const ctx = React.useContext(ScenarioContext);
  if (!ctx) {
    throw new Error("useScenarios must be used inside ScenarioProvider.");
  }
  return ctx;
}
