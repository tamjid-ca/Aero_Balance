"use client";

import * as React from "react";
import {
  AircraftProfileSchema,
  createDemoAircraftProfile,
  type AircraftProfile,
} from "@/domain/aircraft";

interface AircraftProfileContextValue {
  profiles: AircraftProfile[];
  selectedProfileId: string;
  selectedProfile: AircraftProfile | undefined;
  selectProfile: (id: string) => void;
  saveProfile: (profile: AircraftProfile) => void;
  duplicateProfile: (sourceId: string) => AircraftProfile | null;
  deleteProfile: (id: string) => void;
  resetToDemoDefaults: () => void;
}

const AircraftProfileContext = React.createContext<AircraftProfileContextValue | null>(
  null
);

export function AircraftProfileProvider({ children }: { children: React.ReactNode }) {
  const [profiles, setProfiles] = React.useState<AircraftProfile[]>(() => [
    createDemoAircraftProfile(),
  ]);
  const [selectedProfileId, setSelectedProfileId] = React.useState<string>(
    "demo-aerotrainer-at400"
  );

  const selectedProfile = React.useMemo(
    () => profiles.find((profile) => profile.id === selectedProfileId) ?? profiles[0],
    [profiles, selectedProfileId]
  );

  const selectProfile = React.useCallback((id: string) => {
    setSelectedProfileId(id);
  }, []);

  const saveProfile = React.useCallback((rawProfile: AircraftProfile) => {
    const validated = AircraftProfileSchema.parse(rawProfile);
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
      const next = profiles.filter((item) => item.id !== id);
      setProfiles(next);
      if (selectedProfileId === id) {
        setSelectedProfileId(next[0]?.id ?? "");
      }
    },
    [profiles, selectedProfileId]
  );

  const resetToDemoDefaults = React.useCallback(() => {
    const freshDemo = createDemoAircraftProfile();
    setProfiles([freshDemo]);
    setSelectedProfileId(freshDemo.id);
  }, []);

  const value = React.useMemo<AircraftProfileContextValue>(
    () => ({
      profiles,
      selectedProfileId: selectedProfile?.id ?? "",
      selectedProfile,
      selectProfile,
      saveProfile,
      duplicateProfile,
      deleteProfile,
      resetToDemoDefaults,
    }),
    [
      profiles,
      selectedProfile,
      selectProfile,
      saveProfile,
      duplicateProfile,
      deleteProfile,
      resetToDemoDefaults,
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
