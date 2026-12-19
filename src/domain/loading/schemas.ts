import { z } from "zod";
import { StationCategorySchema } from "@/domain/aircraft";

const finiteNumber = (label: string) =>
  z
    .number({ message: `${label} must be a valid number.` })
    .refine((value) => Number.isFinite(value), {
      message: `${label} must be a finite number.`,
    });

const nonNegativeFiniteNumber = (label: string) =>
  finiteNumber(label).refine((value) => value >= 0, {
    message: `${label} cannot be negative.`,
  });

export const LoadingItemSchema = z
  .object({
    id: z.string().trim().min(1, "Loading item ID is required.").max(80),
    label: z.string().trim().min(1, "Item label is required.").max(120),
    category: StationCategorySchema,
    stationId: z.string().trim().min(1).max(80).nullable(),
    customArm: finiteNumber("Custom arm").optional(),
    weight: nonNegativeFiniteNumber("Load weight"),
    weightUnit: z.enum(["lb", "kg"]),
    armUnit: z.enum(["in", "mm"]).optional(),
    enabled: z.boolean(),
    notes: z.string().trim().max(300).optional(),
  })
  .superRefine((item, ctx) => {
    if (item.stationId === null && item.customArm === undefined) {
      ctx.addIssue({
        code: "custom",
        path: ["customArm"],
        message: "Custom arm is required when no loading station is selected.",
      });
    }
  });

export const LoadingConfigurationSchema = z.object({
  id: z.string().trim().min(1, "Configuration ID is required.").max(80),
  name: z.string().trim().min(1, "Configuration name is required.").max(140),
  aircraftProfileId: z
    .string()
    .trim()
    .min(1, "Aircraft profile ID is required.")
    .max(80),
  items: z.array(LoadingItemSchema),
  notes: z.string().trim().max(600).optional(),
});
