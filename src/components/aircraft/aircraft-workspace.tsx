"use client";

import * as React from "react";
import { FlaskConical, Plane, Plus, RotateCcw } from "lucide-react";
import { StatusIndicator } from "@/components/common/status-indicator";
import { useAircraftProfiles } from "@/components/providers/aircraft-profile-provider";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  createBlankUserProfileTemplate,
  type AircraftProfile,
} from "@/domain/aircraft";
import { cn } from "@/lib/utils";
import { AircraftProfileForm } from "./aircraft-profile-form";
import { ProfileDetailView } from "./profile-detail-view";

type WorkspaceMode =
  | { kind: "view" }
  | { kind: "create"; draft: AircraftProfile }
  | { kind: "edit"; draft: AircraftProfile };

export function AircraftWorkspace() {
  const {
    profiles,
    selectedProfile,
    selectProfile,
    saveProfile,
    duplicateProfile,
    deleteProfile,
    resetToDemoDefaults,
  } = useAircraftProfiles();

  const [mode, setMode] = React.useState<WorkspaceMode>({ kind: "view" });

  const startCreate = () => {
    const newId = `user-aircraft-${Date.now().toString(36).slice(-6)}`;
    setMode({
      kind: "create",
      draft: createBlankUserProfileTemplate(newId),
    });
  };

  const startEdit = (profile: AircraftProfile) => {
    setMode({
      kind: "edit",
      draft: structuredClone(profile),
    });
  };

  const handleSave = (profile: AircraftProfile) => {
    saveProfile(profile);
    setMode({ kind: "view" });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left Profile Selector Rail */}
      <aside className="space-y-4 lg:col-span-4">
        <Card className="border-border bg-card shadow-xs">
          <CardHeader className="border-b border-border/60">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-base font-semibold">
                Configured Profiles ({profiles.length})
              </CardTitle>
              <Button
                type="button"
                size="sm"
                onClick={startCreate}
                className="min-h-11 sm:min-h-9"
              >
                <Plus aria-hidden="true" className="size-4" />
                New Profile
              </Button>
            </div>
            <CardDescription>
              Profiles persist automatically in local browser storage; export or manage
              backups in Settings.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5 pt-4">
            {profiles.map((profile) => {
              const isSelected = selectedProfile?.id === profile.id;
              const isDemo = profile.dataClassification === "demonstration";
              return (
                <button
                  key={profile.id}
                  type="button"
                  onClick={() => {
                    selectProfile(profile.id);
                    setMode({ kind: "view" });
                  }}
                  aria-pressed={isSelected}
                  className={cn(
                    "flex w-full flex-col gap-1.5 rounded-lg border p-3 text-left transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                    isSelected
                      ? "border-sky-500 bg-sky-50/70 shadow-xs"
                      : "border-border bg-background hover:bg-muted/40"
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground">
                      {isDemo ? (
                        <FlaskConical
                          aria-hidden="true"
                          className="size-4 shrink-0 text-cyan-700"
                        />
                      ) : (
                        <Plane
                          aria-hidden="true"
                          className="size-4 shrink-0 text-primary"
                        />
                      )}
                      <span>{profile.name}</span>
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {profile.variantOrModel}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    {isDemo ? (
                      <StatusIndicator variant="demo" label="Fictional Demo" />
                    ) : profile.validationStatus === "source_referenced" ? (
                      <StatusIndicator variant="info" label="Source-Referenced" />
                    ) : (
                      <StatusIndicator variant="caution" label="Incomplete Data" />
                    )}
                    <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                      BEW {profile.emptyWeight} {profile.units.weight}
                    </span>
                  </div>
                </button>
              );
            })}

            <div className="border-t border-border/60 pt-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  resetToDemoDefaults();
                  setMode({ kind: "view" });
                }}
                className="min-h-11 w-full sm:min-h-9"
              >
                <RotateCcw aria-hidden="true" className="size-4" />
                Reset to Demo Default
              </Button>
            </div>
          </CardContent>
        </Card>
      </aside>

      {/* Main Inspector / Editor Area */}
      <div className="lg:col-span-8">
        {mode.kind === "create" || mode.kind === "edit" ? (
          <AircraftProfileForm
            key={`${mode.kind}-${mode.draft.id}`}
            initialProfile={mode.draft}
            mode={mode.kind}
            onSubmitProfile={handleSave}
            onCancel={() => setMode({ kind: "view" })}
          />
        ) : selectedProfile ? (
          <ProfileDetailView
            profile={selectedProfile}
            canDelete={profiles.length > 1}
            onEdit={() => startEdit(selectedProfile)}
            onDuplicate={() => duplicateProfile(selectedProfile.id)}
            onDelete={() => deleteProfile(selectedProfile.id)}
          />
        ) : null}
      </div>
    </div>
  );
}
