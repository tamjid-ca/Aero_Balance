import { z } from "zod";
import type { CgEnvelopeVertex } from "./types";

const finiteNumber = (label: string) =>
  z
    .number({ message: `${label} must be a valid number.` })
    .refine((value) => Number.isFinite(value), {
      message: `${label} must be a finite number.`,
    });

const positiveFiniteNumber = (label: string) =>
  finiteNumber(label).refine((value) => value > 0, {
    message: `${label} must be greater than zero.`,
  });

const nonNegativeFiniteNumber = (label: string) =>
  finiteNumber(label).refine((value) => value >= 0, {
    message: `${label} cannot be negative.`,
  });

const optionalPositiveFiniteNumber = (label: string) =>
  positiveFiniteNumber(label).optional();

const trimmedRequiredString = (label: string, maxLength = 160) =>
  z
    .string({ message: `${label} is required.` })
    .trim()
    .min(1, `${label} is required.`)
    .max(maxLength, `${label} must be ${maxLength} characters or fewer.`);

const optionalTrimmedString = (maxLength = 500) =>
  z
    .string()
    .trim()
    .max(maxLength, `Must be ${maxLength} characters or fewer.`)
    .optional()
    .transform((val) => (val === "" ? undefined : val));

/**
 * Shoelace formula returning signed polygon area for ordered (cg, weight) vertices.
 * Used to verify an envelope polygon is non-degenerate (non-zero area).
 */
export function computeEnvelopePolygonArea(
  vertices: readonly CgEnvelopeVertex[]
): number {
  if (vertices.length < 3) {
    return 0;
  }
  let doubleArea = 0;
  for (let i = 0; i < vertices.length; i += 1) {
    const current = vertices[i];
    const next = vertices[(i + 1) % vertices.length];
    if (!current || !next) {
      continue;
    }
    doubleArea += current.cg * next.weight - next.cg * current.weight;
  }
  return Math.abs(doubleArea) / 2;
}

export const MeasurementUnitsSchema = z.discriminatedUnion("system", [
  z.object({
    system: z.literal("imperial"),
    weight: z.literal("lb"),
    arm: z.literal("in"),
    moment: z.literal("lb-in"),
  }),
  z.object({
    system: z.literal("metric"),
    weight: z.literal("kg"),
    arm: z.literal("mm"),
    moment: z.literal("kg-mm"),
  }),
]);

export const AircraftCategorySchema = z.enum([
  "single_engine",
  "multi_engine",
  "utility_cargo",
  "helicopter",
  "other",
]);

export const DataClassificationSchema = z.enum(["demonstration", "user_documented"]);

export const DataValidationStatusSchema = z.enum([
  "demo_synthetic",
  "source_referenced",
  "incomplete_source_data",
]);

export const StationCategorySchema = z.enum([
  "seat",
  "baggage",
  "cargo",
  "fuel",
  "other",
]);

export const SourceReferenceSchema = z.object({
  documentTitle: trimmedRequiredString("Document title", 200),
  issuingAuthority: trimmedRequiredString("Issuing authority / publisher", 160),
  revisionOrDate: trimmedRequiredString("Revision or publication date", 100),
  pageOrSection: trimmedRequiredString("Page or section reference", 100),
  aircraftModelVariant: trimmedRequiredString("Applicable model / variant", 140),
  applicabilityNotes: optionalTrimmedString(600),
});

export const LoadingStationSchema = z.object({
  id: trimmedRequiredString("Station ID", 80),
  name: trimmedRequiredString("Station name", 120),
  category: StationCategorySchema,
  arm: finiteNumber("Station arm"),
  maxWeight: optionalPositiveFiniteNumber("Station max weight"),
  notes: optionalTrimmedString(300),
  layoutSlot: optionalTrimmedString(60),
});

export const WeightLimitsSchema = z
  .object({
    maxRampWeight: optionalPositiveFiniteNumber("Max ramp weight"),
    maxTakeoffWeight: optionalPositiveFiniteNumber("Max takeoff weight"),
    maxLandingWeight: optionalPositiveFiniteNumber("Max landing weight"),
    maxZeroFuelWeight: optionalPositiveFiniteNumber("Max zero-fuel weight"),
  })
  .superRefine((limits, ctx) => {
    if (
      limits.maxRampWeight !== undefined &&
      limits.maxTakeoffWeight !== undefined &&
      limits.maxRampWeight < limits.maxTakeoffWeight
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["maxRampWeight"],
        message: "Max ramp weight cannot be lower than max takeoff weight.",
      });
    }
    if (
      limits.maxTakeoffWeight !== undefined &&
      limits.maxLandingWeight !== undefined &&
      limits.maxLandingWeight > limits.maxTakeoffWeight
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["maxLandingWeight"],
        message: "Max landing weight cannot exceed max takeoff weight.",
      });
    }
    if (
      limits.maxTakeoffWeight !== undefined &&
      limits.maxZeroFuelWeight !== undefined &&
      limits.maxZeroFuelWeight > limits.maxTakeoffWeight
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["maxZeroFuelWeight"],
        message: "Max zero-fuel weight cannot exceed max takeoff weight.",
      });
    }
  });

export const CgEnvelopeVertexSchema = z.object({
  cg: finiteNumber("Envelope CG coordinate"),
  weight: nonNegativeFiniteNumber("Envelope weight coordinate"),
});

export const CgEnvelopeDefinitionSchema = z
  .object({
    id: trimmedRequiredString("Envelope ID", 80),
    name: trimmedRequiredString("Envelope name", 120),
    applicableConditions: optionalTrimmedString(300),
    vertices: z
      .array(CgEnvelopeVertexSchema)
      .min(3, "A polygonal CG envelope requires at least 3 vertices."),
  })
  .superRefine((envelope, ctx) => {
    if (computeEnvelopePolygonArea(envelope.vertices) <= 1e-6) {
      ctx.addIssue({
        code: "custom",
        path: ["vertices"],
        message:
          "CG envelope vertices must form a closed polygon with non-zero area (not collinear).",
      });
    }
  });

export const AircraftProfileSchema = z
  .object({
    id: trimmedRequiredString("Profile ID", 80),
    name: trimmedRequiredString("Aircraft name", 140),
    variantOrModel: trimmedRequiredString("Variant or model", 120),
    category: AircraftCategorySchema,
    dataClassification: DataClassificationSchema,
    validationStatus: DataValidationStatusSchema,
    dataRevision: trimmedRequiredString("Data revision", 80),
    units: MeasurementUnitsSchema,
    datumDescription: trimmedRequiredString("Datum description", 240),
    emptyWeight: positiveFiniteNumber("Basic empty weight"),
    emptyInputMode: z.enum(["arm", "moment"]),
    emptyArm: finiteNumber("Empty arm").optional(),
    emptyMoment: finiteNumber("Empty moment").optional(),
    weightLimits: WeightLimitsSchema,
    stations: z
      .array(LoadingStationSchema)
      .min(1, "Configure at least one loading station."),
    cgEnvelopes: z.array(CgEnvelopeDefinitionSchema),
    sourceReference: SourceReferenceSchema.optional(),
    demoNotice: optionalTrimmedString(400),
    notes: optionalTrimmedString(800),
  })
  .superRefine((profile, ctx) => {
    if (profile.emptyInputMode === "arm" && profile.emptyArm === undefined) {
      ctx.addIssue({
        code: "custom",
        path: ["emptyArm"],
        message: "Empty arm is required when empty input mode is 'arm'.",
      });
    }

    if (profile.emptyInputMode === "moment" && profile.emptyMoment === undefined) {
      ctx.addIssue({
        code: "custom",
        path: ["emptyMoment"],
        message: "Empty moment is required when empty input mode is 'moment'.",
      });
    }

    const seenStationIds = new Set<string>();
    profile.stations.forEach((station, index) => {
      if (seenStationIds.has(station.id)) {
        ctx.addIssue({
          code: "custom",
          path: ["stations", index, "id"],
          message: `Duplicate station ID "${station.id}". Each station must have a unique ID.`,
        });
      }
      seenStationIds.add(station.id);
    });

    const seenEnvelopeIds = new Set<string>();
    profile.cgEnvelopes.forEach((env, index) => {
      if (seenEnvelopeIds.has(env.id)) {
        ctx.addIssue({
          code: "custom",
          path: ["cgEnvelopes", index, "id"],
          message: `Duplicate envelope ID "${env.id}".`,
        });
      }
      seenEnvelopeIds.add(env.id);
    });

    if (profile.dataClassification === "demonstration") {
      if (profile.validationStatus !== "demo_synthetic") {
        ctx.addIssue({
          code: "custom",
          path: ["validationStatus"],
          message:
            "Demonstration profiles must use 'demo_synthetic' validation status.",
        });
      }
      if (!profile.demoNotice) {
        ctx.addIssue({
          code: "custom",
          path: ["demoNotice"],
          message:
            "Demonstration profiles must include an explicit fictional demo notice.",
        });
      }
    }

    if (profile.dataClassification === "user_documented") {
      if (profile.validationStatus === "demo_synthetic") {
        ctx.addIssue({
          code: "custom",
          path: ["validationStatus"],
          message:
            "User-documented profiles cannot use 'demo_synthetic' validation status.",
        });
      }

      const hasOperatingLimits =
        profile.cgEnvelopes.length > 0 ||
        profile.weightLimits.maxRampWeight !== undefined ||
        profile.weightLimits.maxTakeoffWeight !== undefined ||
        profile.weightLimits.maxLandingWeight !== undefined ||
        profile.weightLimits.maxZeroFuelWeight !== undefined ||
        profile.stations.some((station) => station.maxWeight !== undefined);

      if (hasOperatingLimits && !profile.sourceReference) {
        ctx.addIssue({
          code: "custom",
          path: ["sourceReference"],
          message:
            "Traceable source reference metadata is required whenever operating weight limits or CG envelopes are configured for a real/user aircraft.",
        });
      }

      if (
        profile.validationStatus === "source_referenced" &&
        !profile.sourceReference
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["sourceReference"],
          message:
            "Source reference metadata is required for 'source_referenced' validation status.",
        });
      }
    }
  });
