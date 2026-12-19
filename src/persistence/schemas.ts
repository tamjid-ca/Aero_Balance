import { z } from "zod";
import { AircraftProfileSchema } from "@/domain/aircraft";
import { LoadingItemSchema } from "@/domain/loading";
import {
  LoadingScenarioSchema,
  ScenarioBaselineOverrideSchema,
} from "@/domain/scenarios";
import { PERSISTENCE_SCHEMA_VERSION } from "./types";

export const SimulatorSettingsSchema = z.object({
  unitSystem: z.enum(["imperial_lb_in", "metric_kg_mm"]),
  weightPrecisionDecimals: z.union([z.literal(0), z.literal(1), z.literal(2)]),
  cgPrecisionDecimals: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  showZeroFuelOnEnvelope: z.boolean(),
  confirmBeforeClearingStorage: z.boolean(),
});

export const PersistedWorkbenchSessionSchema = z.object({
  items: z.array(LoadingItemSchema),
  baselineOverride: ScenarioBaselineOverrideSchema.nullable(),
});

export const PersistedWorkbenchStateSchema = z.object({
  sessionsByProfile: z.record(z.string(), PersistedWorkbenchSessionSchema),
  selectedEnvelopeByProfile: z.record(z.string(), z.string()),
});

export const PersistedProfilesEnvelopeSchema = z.object({
  schemaVersion: z.literal(PERSISTENCE_SCHEMA_VERSION),
  savedAt: z.string().min(1),
  selectedProfileId: z.string(),
  profiles: z.array(z.unknown()),
});

export const PersistedWorkbenchEnvelopeSchema = z.object({
  schemaVersion: z.literal(PERSISTENCE_SCHEMA_VERSION),
  savedAt: z.string().min(1),
  data: z.unknown(),
});

export const PersistedScenariosEnvelopeSchema = z.object({
  schemaVersion: z.literal(PERSISTENCE_SCHEMA_VERSION),
  savedAt: z.string().min(1),
  activeIdByProfile: z.record(z.string(), z.string()),
  baselineIdByProfile: z.record(z.string(), z.string()),
  comparedIdsByProfile: z.record(z.string(), z.array(z.string())),
  scenarios: z.array(z.unknown()),
});

export const PersistedSettingsEnvelopeSchema = z.object({
  schemaVersion: z.literal(PERSISTENCE_SCHEMA_VERSION),
  savedAt: z.string().min(1),
  data: SimulatorSettingsSchema,
});

export const BackupBundleOuterSchema = z.object({
  schemaVersion: z.literal(PERSISTENCE_SCHEMA_VERSION),
  exportedAt: z.string().min(1),
  application: z.literal("AeroBalance"),
  educationalNotice: z.string().min(1),
  profiles: z.object({
    selectedProfileId: z.string(),
    profiles: z.array(z.unknown()),
  }),
  workbench: PersistedWorkbenchStateSchema,
  scenarios: z.object({
    activeIdByProfile: z.record(z.string(), z.string()),
    baselineIdByProfile: z.record(z.string(), z.string()),
    comparedIdsByProfile: z.record(z.string(), z.array(z.string())),
    scenarios: z.array(z.unknown()),
  }),
  settings: SimulatorSettingsSchema,
});

export function validateProfileArrayWithQuarantine(rawProfiles: readonly unknown[]): {
  valid: z.infer<typeof AircraftProfileSchema>[];
  warnings: string[];
} {
  const valid: z.infer<typeof AircraftProfileSchema>[] = [];
  const warnings: string[] = [];

  rawProfiles.forEach((entry, idx) => {
    const parsed = AircraftProfileSchema.safeParse(entry);
    if (parsed.success) {
      valid.push(parsed.data);
    } else {
      const issueMsg = parsed.error.issues[0]?.message ?? "Invalid profile schema.";
      warnings.push(`Skipped invalid aircraft profile #${idx + 1}: ${issueMsg}`);
    }
  });

  return { valid, warnings };
}

export function validateScenarioArrayWithQuarantine(rawScenarios: readonly unknown[]): {
  valid: z.infer<typeof LoadingScenarioSchema>[];
  warnings: string[];
} {
  const valid: z.infer<typeof LoadingScenarioSchema>[] = [];
  const warnings: string[] = [];

  rawScenarios.forEach((entry, idx) => {
    const parsed = LoadingScenarioSchema.safeParse(entry);
    if (parsed.success) {
      valid.push(parsed.data);
    } else {
      const issueMsg = parsed.error.issues[0]?.message ?? "Invalid scenario schema.";
      warnings.push(`Skipped invalid scenario #${idx + 1}: ${issueMsg}`);
    }
  });

  return { valid, warnings };
}
