"use client";

import * as React from "react";
import {
  AircraftProfileSchema,
  createDemoAircraftProfile,
  type AircraftProfile,
} from "@/domain/aircraft";
import {
  getBrowserAeroBalanceRepository,
  type AeroBalanceRepository,
  type PersistedProfilesState,
} from "@/persistence";

interface AircraftProfileContextValue {
  profiles: AircraftProfile[];
  selectedProfileId: string;
  selectedProfile: AircraftProfile | undefined;
  persistenceNotices: string[];
  selectProfile: (id: string) => void;
  saveProfile: (profile: AircraftProfile) => void;
  duplicateProfile: (sourceId: string) => AircraftProfile | null;
  deleteProfile: (id: string) => void;
  resetToDemoDefaults: () => void;
  replacePersistedProfiles: (
    state: PersistedProfilesState,
    options?: { persist?: boolean }
  ) => void;
  resetProfilesAfterStorageClear: () => void;
}

const AircraftProfileContext = React.createContext<AircraftProfileContextValue | null>(
  null
);

export function AircraftProfileProvider({
  children,
  repository,
}: {
  children: React.ReactNode;
  repository?: AeroBalanceRepository;
}) {
  const resolvedRepo = React.useMemo(
    () => repository ?? getBrowserAeroBalanceRepository(),
    [repository]
  );

  const [profiles, setProfiles] = React.useState<AircraftProfile[]>(() => [
    createDemoAircraftProfile(),
  ]);
  const [selectedProfileId, setSelectedProfileId] = React.useState<string>(
    "demo-aerotrainer-at400"
  );
  const [persistenceNotices, setPersistenceNotices] = React.useState<string[]>([]);
  const hasUserMutatedRef = React.useRef(false);

  React.useEffect(() => {
    let cancelled = false;
    void resolvedRepo.loadProfiles().then((res) => {
      if (cancelled) return;
      if (res.status === "loaded" && !hasUserMutatedRef.current) {
        setProfiles(res.value.profiles);
        setSelectedProfileId(res.value.selectedProfileId);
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
    void resolvedRepo.saveProfiles({ profiles, selectedProfileId });
  }, [profiles, selectedProfileId, resolvedRepo]);

  const selectedProfile = React.useMemo(
    () => profiles.find((profile) => profile.id === selectedProfileId) ?? profiles[0],
    [profiles, selectedProfileId]
  );

  const selectProfile = React.useCallback((id: string) => {
    hasUserMutatedRef.current = true;
    setSelectedProfileId(id);
  }, []);

  const saveProfile = React.useCallback((rawProfile: AircraftProfile) => {
    const validated = AircraftProfileSchema.parse(rawProfile);
    hasUserMutatedRef.current = true;
    setPersistenceNotices([]);
    setProfiles((prev) => {
      const exists = prev.some((item) => item.id === validated.id);
      if (exists) {
        return prev.map((item) => (item.id === validated.id ? validated : item));
      }
      return [...prev, validated];
    });
    setSelectedProfileId(validated.id);
  }, []);

  const duplicateProfile = React.useCallback(
    (sourceId: string): AircraftProfile | null => {
      const source = profiles.find((item) => item.id === sourceId);
      if (!source) {
        return null;
      }
      hasUserMutatedRef.current = true;
      setPersistenceNotices([]);
      const uniqueSuffix = Date.now().toString(36).slice(-5);
      const clone: AircraftProfile = {
        ...structuredClone(source),
        id: `${source.id}-copy-${uniqueSuffix}`,
        name: `${source.name} (Copy)`,
      };
      setProfiles((prev) => [...prev, clone]);
      setSelectedProfileId(clone.id);
      return clone;
    },
    [profiles]
  );

  const deleteProfile = React.useCallback(
    (id: string) => {
      if (profiles.length <= 1) {
        return;
      }
      hasUserMutatedRef.current = true;
      setPersistenceNotices([]);
      const next = profiles.filter((item) => item.id !== id);
      setProfiles(next);
      if (selectedProfileId === id) {
        setSelectedProfileId(next[0]?.id ?? "");
      }
    },
    [profiles, selectedProfileId]
  );

  const resetToDemoDefaults = React.useCallback(() => {
    hasUserMutatedRef.current = true;
    setPersistenceNotices([]);
    const freshDemo = createDemoAircraftProfile();
    setProfiles([freshDemo]);
    setSelectedProfileId(freshDemo.id);
  }, []);

  const replacePersistedProfiles = React.useCallback(
    (state: PersistedProfilesState, options?: { persist?: boolean }) => {
      hasUserMutatedRef.current = options?.persist ?? true;
      setPersistenceNotices([]);
      setProfiles(
        state.profiles.length > 0 ? state.profiles : [createDemoAircraftProfile()]
      );
      setSelectedProfileId(state.selectedProfileId || "demo-aerotrainer-at400");
    },
    []
  );

  const resetProfilesAfterStorageClear = React.useCallback(() => {
    hasUserMutatedRef.current = false;
    setPersistenceNotices([]);
    const freshDemo = createDemoAircraftProfile();
    setProfiles([freshDemo]);
    setSelectedProfileId(freshDemo.id);
  }, []);

  const value = React.useMemo<AircraftProfileContextValue>(
    () => ({
      profiles,
      selectedProfileId: selectedProfile?.id ?? "",
      selectedProfile,
      persistenceNotices,
      selectProfile,
      saveProfile,
      duplicateProfile,
      deleteProfile,
      resetToDemoDefaults,
      replacePersistedProfiles,
      resetProfilesAfterStorageClear,
    }),
    [
      profiles,
      selectedProfile,
      persistenceNotices,
      selectProfile,
      saveProfile,
      duplicateProfile,
      deleteProfile,
      resetToDemoDefaults,
      replacePersistedProfiles,
      resetProfilesAfterStorageClear,
    ]
  );

  return (
    <AircraftProfileContext.Provider value={value}>
      {children}
    </AircraftProfileContext.Provider>
  );
}

export function useAircraftProfiles(): AircraftProfileContextValue {
  const ctx = React.useContext(AircraftProfileContext);
  if (!ctx) {
    throw new Error("useAircraftProfiles must be used inside AircraftProfileProvider.");
  }
  return ctx;
}
