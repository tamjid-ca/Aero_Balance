import type { MeasurementUnits } from "@/domain/aircraft";
import type {
  LoadingItem,
  SupportedOrFutureArmUnit,
  SupportedOrFutureWeightUnit,
} from "@/domain/loading";
import type { CalculationIssue } from "./types";

/** Exact International Avoirdupois Pound to Kilogram factor. */
export const POUNDS_TO_KILOGRAMS = 0.45359237;

/** Exact International Inch to Millimeter factor. */
export const INCHES_TO_MILLIMETERS = 25.4;

export function normalizeSignedZero(value: number): number {
  return value === 0 ? 0 : value;
}

export function validateMeasurementUnits(
  units: MeasurementUnits
): CalculationIssue | null {
  if (
    units.system !== "imperial" ||
    units.weight !== "lb" ||
    units.arm !== "in" ||
    units.moment !== "lb-in"
  ) {
    return {
      code: "unit_mismatch",
      field: "units",
      message: `Unsupported or inconsistent measurement unit configuration (${String(units.weight)} / ${String(units.arm)} / ${String(units.moment)}). MVP requires lb, in, and lb-in.`,
    };
  }
  return null;
}

export function checkLoadingItemUnitCompatibility(
  item: LoadingItem,
  profileUnits: MeasurementUnits
): CalculationIssue | null {
  if (item.weightUnit !== profileUnits.weight) {
    return {
      code: "unit_mismatch",
      itemId: item.id,
      field: "weightUnit",
      message: `Item "${item.label}" uses weight unit "${item.weightUnit}", which does not match the aircraft profile unit "${profileUnits.weight}".`,
    };
  }
  if (item.armUnit !== undefined && item.armUnit !== profileUnits.arm) {
    return {
      code: "unit_mismatch",
      itemId: item.id,
      field: "armUnit",
      message: `Item "${item.label}" uses arm unit "${item.armUnit}", which does not match the aircraft profile unit "${profileUnits.arm}".`,
    };
  }
  return null;
}

export function convertWeight(
  value: number,
  from: SupportedOrFutureWeightUnit,
  to: SupportedOrFutureWeightUnit
): number | null {
  if (!Number.isFinite(value)) {
    return null;
  }
  if (from === to) {
    return normalizeSignedZero(value);
  }
  const converted =
    from === "lb" ? value * POUNDS_TO_KILOGRAMS : value / POUNDS_TO_KILOGRAMS;
  return Number.isFinite(converted) ? normalizeSignedZero(converted) : null;
}

export function convertArm(
  value: number,
  from: SupportedOrFutureArmUnit,
  to: SupportedOrFutureArmUnit
): number | null {
  if (!Number.isFinite(value)) {
    return null;
  }
  if (from === to) {
    return normalizeSignedZero(value);
  }
  const converted =
    from === "in" ? value * INCHES_TO_MILLIMETERS : value / INCHES_TO_MILLIMETERS;
  return Number.isFinite(converted) ? normalizeSignedZero(converted) : null;
}
