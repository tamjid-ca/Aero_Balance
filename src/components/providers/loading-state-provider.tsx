"use client";

import * as React from "react";
import type { AircraftProfile, EmptyInputMode } from "@/domain/aircraft";
import {
  calculateWeightAndBalance,
  type WeightAndBalanceResult,
} from "@/domain/calculations";
import {
  evaluateWeightAndBalance,
  type LoadingEvaluationResult,
} from "@/domain/envelope";
import {
  addLoadingItem,
  createZeroedItemsForProfile,
  removeLoadingItem,
  toggleLoadingItem,
  updateLoadingItem,
  type LoadingItem,
} from "@/domain/loading";
import {
  getBrowserAeroBalanceRepository,
  type AeroBalanceRepository,
  type PersistedWorkbenchState,
} from "@/persistence";
import { useAircraftProfiles } from "./aircraft-profile-provider";

export interface EmptyBaselineOverride {
  emptyWeight: number;
  emptyInputMode: EmptyInputMode;
  emptyArm?: number;
  emptyMoment?: number;
}

interface ProfileLoadingSession {
  items: LoadingItem[];
  baselineOverride: EmptyBaselineOverride | null;
}

interface LoadingStateContextValue {
  activeItems: LoadingItem[];
  baselineOverride: EmptyBaselineOverride | null;
  effectiveProfile: AircraftProfile | undefined;
  calculationResult: WeightAndBalanceResult | null;
  selectedEnvelopeId: string | undefined;
  evaluationResult: LoadingEvaluationResult | null;
  isBaselineModified: boolean;
  canLoadDemoSample: boolean;
  sessionsByProfile: Record<string, ProfileLoadingSession>;
  selectedEnvelopeByProfile: Record<string, string>;
  persistenceNotices: string[];
  addItem: (item: Omit<LoadingItem, "id">) => void;
  updateItem: (itemId: string, patch: Partial<Omit<LoadingItem, "id">>) => void;
  removeItem: (itemId: string) => void;
  toggleItem: (itemId: string, enabled?: boolean) => void;
  setBaselineOverride: (next: EmptyBaselineOverride) => void;
  setSelectedEnvelopeId: (envelopeId: string) => void;
  resetBaselineToProfile: () => void;
  resetItemsToZero: () => void;
  resetAllToProfileDefaults: () => void;
  loadFictionalDemoExample: () => void;
  loadConfigurationForProfile: (
    profileId: string,
    snapshot: {
      items: readonly LoadingItem[];
      baselineOverride: EmptyBaselineOverride | null;
      selectedEnvelopeId?: string;
    }
  ) => void;
  replacePersistedWorkbench: (state: PersistedWorkbenchState) => void;
  resetWorkbenchAfterStorageClear: () => void;
}

const LoadingStateContext = React.createContext<LoadingStateContextValue | null>(null);

function createFictionalDemoExampleItems(profile: AircraftProfile): LoadingItem[] {
  const sampleWeightsByStationId: Record<string, number> = {
    "nose-bay": 30,
    "front-seats": 340,
    "rear-seats": 150,
    "wing-fuel": 240,
    "aft-baggage": 40,
  };

  return profile.stations.map((station, index) => ({
    id: `demo-load-${station.id}-${index + 1}`,
    label: station.name,
    category: station.category,
    stationId: station.id,
    weight: sampleWeightsByStationId[station.id] ?? 0,
    weightUnit: profile.units.weight,
    armUnit: profile.units.arm,
    enabled: true,
    notes: station.notes,
  }));
}

export function LoadingStateProvider({
  children,
  repository,
}: {
  children: React.ReactNode;
  repository?: AeroBalanceRepository;
}) {
  const { selectedProfile } = useAircraftProfiles();
  const resolvedRepo = React.useMemo(
    () => repository ?? getBrowserAeroBalanceRepository(),
    [repository]
  );
  const [sessions, setSessions] = React.useState<Record<string, ProfileLoadingSession>>(
    {}
  );
  const [selectedEnvelopeByProfile, setSelectedEnvelopeByProfile] = React.useState<
    Record<string, string>
  >({});
  const [persistenceNotices, setPersistenceNotices] = React.useState<string[]>([]);
  const hasUserMutatedRef = React.useRef(false);

  React.useEffect(() => {
    let cancelled = false;
    void resolvedRepo.loadWorkbench().then((res) => {
      if (cancelled) return;
      if (res.status === "loaded" && !hasUserMutatedRef.current) {
        setSessions(res.value.sessionsByProfile);
        setSelectedEnvelopeByProfile(res.value.selectedEnvelopeByProfile);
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
    void resolvedRepo.saveWorkbench({
      sessionsByProfile: sessions,
      selectedEnvelopeByProfile,
    });
  }, [sessions, selectedEnvelopeByProfile, resolvedRepo]);

  const profileId = selectedProfile?.id ?? "";

  const activeSession = React.useMemo<ProfileLoadingSession>(() => {
    if (!selectedProfile) {
      return { items: [], baselineOverride: null };
    }
    const existing = sessions[selectedProfile.id];
    if (existing) {
      return existing;
    }
    return {
      items: createZeroedItemsForProfile(selectedProfile),
      baselineOverride: null,
    };
  }, [selectedProfile, sessions]);

  const updateCurrentSession = React.useCallback(
    (updater: (current: ProfileLoadingSession) => ProfileLoadingSession) => {
      if (!selectedProfile) {
        return;
      }
      hasUserMutatedRef.current = true;
      setPersistenceNotices([]);
      setSessions((prev) => {
        const current = prev[selectedProfile.id] ?? {
          items: createZeroedItemsForProfile(selectedProfile),
          baselineOverride: null,
        };
        return {
          ...prev,
          [selectedProfile.id]: updater(current),
        };
      });
    },
    [selectedProfile]
  );

  const addItem = React.useCallback(
    (itemInput: Omit<LoadingItem, "id">) => {
      const uniqueId = `load-${Date.now().toString(36)}-${Math.random()
        .toString(36)
        .slice(2, 6)}`;
      updateCurrentSession((current) => ({
        ...current,
        items: addLoadingItem(current.items, { ...itemInput, id: uniqueId }),
      }));
    },
    [updateCurrentSession]
  );

  const updateItem = React.useCallback(
    (itemId: string, patch: Partial<Omit<LoadingItem, "id">>) => {
      updateCurrentSession((current) => ({
        ...current,
        items: updateLoadingItem(current.items, itemId, patch),
      }));
    },
    [updateCurrentSession]
  );

  const removeItem = React.useCallback(
    (itemId: string) => {
      updateCurrentSession((current) => ({
        ...current,
        items: removeLoadingItem(current.items, itemId),
      }));
    },
    [updateCurrentSession]
  );

  const toggleItem = React.useCallback(
    (itemId: string, enabled?: boolean) => {
      updateCurrentSession((current) => ({
        ...current,
        items: toggleLoadingItem(current.items, itemId, enabled),
      }));
    },
    [updateCurrentSession]
  );

  const setBaselineOverride = React.useCallback(
    (next: EmptyBaselineOverride) => {
      updateCurrentSession((current) => ({
        ...current,
        baselineOverride: next,
      }));
    },
    [updateCurrentSession]
  );

  const resetBaselineToProfile = React.useCallback(() => {
    updateCurrentSession((current) => ({
      ...current,
      baselineOverride: null,
    }));
  }, [updateCurrentSession]);

  const resetItemsToZero = React.useCallback(() => {
    if (!selectedProfile) {
      return;
    }
    updateCurrentSession((current) => ({
      ...current,
      items: createZeroedItemsForProfile(selectedProfile),
    }));
  }, [selectedProfile, updateCurrentSession]);

  const resetAllToProfileDefaults = React.useCallback(() => {
    if (!selectedProfile) {
      return;
    }
    hasUserMutatedRef.current = true;
    setPersistenceNotices([]);
    setSessions((prev) => ({
      ...prev,
      [selectedProfile.id]: {
        items: createZeroedItemsForProfile(selectedProfile),
        baselineOverride: null,
      },
    }));
  }, [selectedProfile]);

  const loadFictionalDemoExample = React.useCallback(() => {
    if (!selectedProfile || selectedProfile.dataClassification !== "demonstration") {
      return;
    }
    hasUserMutatedRef.current = true;
    setPersistenceNotices([]);
    setSessions((prev) => ({
      ...prev,
      [selectedProfile.id]: {
        items: createFictionalDemoExampleItems(selectedProfile),
        baselineOverride: null,
      },
    }));
  }, [selectedProfile]);

  const loadConfigurationForProfile = React.useCallback(
    (
      targetProfileId: string,
      snapshot: {
        items: readonly LoadingItem[];
        baselineOverride: EmptyBaselineOverride | null;
        selectedEnvelopeId?: string;
      }
    ) => {
      hasUserMutatedRef.current = true;
      setPersistenceNotices([]);
      setSessions((prev) => ({
        ...prev,
        [targetProfileId]: {
          items: snapshot.items.map((item) => ({ ...item })),
          baselineOverride: snapshot.baselineOverride
            ? { ...snapshot.baselineOverride }
            : null,
        },
      }));
      const nextEnvelopeId = snapshot.selectedEnvelopeId;
      if (nextEnvelopeId) {
        setSelectedEnvelopeByProfile((prev) => ({
          ...prev,
          [targetProfileId]: nextEnvelopeId,
        }));
      }
    },
    []
  );

  const replacePersistedWorkbench = React.useCallback(
    (state: PersistedWorkbenchState) => {
      hasUserMutatedRef.current = true;
      setPersistenceNotices([]);
      setSessions(state.sessionsByProfile);
      setSelectedEnvelopeByProfile(state.selectedEnvelopeByProfile);
    },
    []
  );

  const resetWorkbenchAfterStorageClear = React.useCallback(() => {
    hasUserMutatedRef.current = false;
    setPersistenceNotices([]);
    setSessions({});
    setSelectedEnvelopeByProfile({});
  }, []);

  const effectiveProfile = React.useMemo<AircraftProfile | undefined>(() => {
    if (!selectedProfile) {
      return undefined;
    }
    if (!activeSession.baselineOverride) {
      return selectedProfile;
    }
    return {
      ...selectedProfile,
      emptyWeight: activeSession.baselineOverride.emptyWeight,
      emptyInputMode: activeSession.baselineOverride.emptyInputMode,
      emptyArm: activeSession.baselineOverride.emptyArm,
      emptyMoment: activeSession.baselineOverride.emptyMoment,
    };
  }, [selectedProfile, activeSession.baselineOverride]);

  const calculationResult = React.useMemo<WeightAndBalanceResult | null>(() => {
    if (!effectiveProfile) {
      return null;
    }
    return calculateWeightAndBalance(effectiveProfile, activeSession.items);
  }, [effectiveProfile, activeSession.items]);

  const selectedEnvelopeId = React.useMemo<string | undefined>(() => {
    if (!effectiveProfile || effectiveProfile.cgEnvelopes.length === 0) {
      return undefined;
    }
    const stored = selectedEnvelopeByProfile[effectiveProfile.id];
    if (stored && effectiveProfile.cgEnvelopes.some((e) => e.id === stored)) {
      return stored;
    }
    return effectiveProfile.cgEnvelopes[0]?.id;
  }, [effectiveProfile, selectedEnvelopeByProfile]);

  const setSelectedEnvelopeId = React.useCallback(
    (envelopeId: string) => {
      if (!selectedProfile) {
        return;
      }
      hasUserMutatedRef.current = true;
      setSelectedEnvelopeByProfile((prev) => ({
        ...prev,
        [selectedProfile.id]: envelopeId,
      }));
    },
    [selectedProfile]
  );

  const evaluationResult = React.useMemo<LoadingEvaluationResult | null>(() => {
    if (!effectiveProfile || !calculationResult) {
      return null;
    }
    return evaluateWeightAndBalance(effectiveProfile, calculationResult, {
      selectedEnvelopeId,
    });
  }, [effectiveProfile, calculationResult, selectedEnvelopeId]);

  const canLoadDemoSample =
    selectedProfile?.dataClassification === "demonstration" &&
    profileId === "demo-aerotrainer-at400";

  const value = React.useMemo<LoadingStateContextValue>(
    () => ({
      activeItems: activeSession.items,
      baselineOverride: activeSession.baselineOverride,
      effectiveProfile,
      calculationResult,
      selectedEnvelopeId,
      evaluationResult,
      isBaselineModified: activeSession.baselineOverride !== null,
      canLoadDemoSample,
      sessionsByProfile: sessions,
      selectedEnvelopeByProfile,
      persistenceNotices,
      addItem,
      updateItem,
      removeItem,
      toggleItem,
      setBaselineOverride,
      setSelectedEnvelopeId,
      resetBaselineToProfile,
      resetItemsToZero,
      resetAllToProfileDefaults,
      loadFictionalDemoExample,
      loadConfigurationForProfile,
      replacePersistedWorkbench,
      resetWorkbenchAfterStorageClear,
    }),
    [
      activeSession.items,
      activeSession.baselineOverride,
      effectiveProfile,
      calculationResult,
      selectedEnvelopeId,
      evaluationResult,
      canLoadDemoSample,
      sessions,
      selectedEnvelopeByProfile,
      persistenceNotices,
      addItem,
      updateItem,
      removeItem,
      toggleItem,
      setBaselineOverride,
      setSelectedEnvelopeId,
      resetBaselineToProfile,
      resetItemsToZero,
      resetAllToProfileDefaults,
      loadFictionalDemoExample,
      loadConfigurationForProfile,
      replacePersistedWorkbench,
      resetWorkbenchAfterStorageClear,
    ]
  );

  return (
    <LoadingStateContext.Provider value={value}>
      {children}
    </LoadingStateContext.Provider>
  );
}

export function useLoadingState(): LoadingStateContextValue {
  const ctx = React.useContext(LoadingStateContext);
  if (!ctx) {
    throw new Error("useLoadingState must be used inside LoadingStateProvider.");
  }
  return ctx;
}
