import { z } from "zod";
import { LoadingItemSchema } from "@/domain/loading";

const finiteNumber = (label: string) =>
  z
    .number({ message: `${label} must be a valid number.` })
    .refine((value) => Number.isFinite(value), {
      message: `${label} must be a finite number.`,
    });

export const ScenarioBaselineOverrideSchema = z
  .object({
    emptyWeight: finiteNumber("Empty weight").refine((value) => value >= 0, {
      message: "Empty weight cannot be negative.",
    }),
    emptyInputMode: z.enum(["arm", "moment"]),
    emptyArm: finiteNumber("Empty arm").optional(),
    emptyMoment: finiteNumber("Empty moment").optional(),
  })
  .superRefine((baseline, ctx) => {
    if (baseline.emptyInputMode === "arm" && baseline.emptyArm === undefined) {
      ctx.addIssue({
        code: "custom",
        path: ["emptyArm"],
        message: "Empty arm is required when input mode is arm.",
      });
    }
    if (baseline.emptyInputMode === "moment" && baseline.emptyMoment === undefined) {
      ctx.addIssue({
        code: "custom",
        path: ["emptyMoment"],
        message: "Empty moment is required when input mode is moment.",
      });
    }
  });

export const LoadingScenarioSchema = z.object({
  id: z.string().trim().min(1, "Scenario ID is required.").max(100),
  name: z.string().trim().min(1, "Scenario name is required.").max(140),
  description: z.string().trim().max(500).optional(),
  aircraftProfileId: z
    .string()
    .trim()
    .min(1, "Aircraft profile ID is required.")
    .max(100),
  selectedEnvelopeId: z.string().trim().min(1).max(100).optional(),
  baselineOverride: ScenarioBaselineOverrideSchema.nullable(),
  items: z.array(LoadingItemSchema),
  isDemoPreset: z.boolean().optional(),
  createdAt: z.string().trim().min(1),
  updatedAt: z.string().trim().min(1),
});
