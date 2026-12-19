import type { MeasurementUnits, MomentUnit } from "@/domain/aircraft";
import type {
  LoadingItem,
  SupportedOrFutureArmUnit,
  SupportedOrFutureWeightUnit,
} from "@/domain/loading";
import type { CalculationIssue } from "./types";

/** Exact international avoirdupois pound to kilogram conversion factor. */
export const POUNDS_TO_KILOGRAMS = 0.45359237;

/** Exact international inch to millimeter conversion factor. */
export const INCHES_TO_MILLIMETERS = 25.4;

/** Exact composite moment conversion factor (lb-in to kg-mm). */
export const POUND_INCHES_TO_KILOGRAM_MILLIMETERS =
  POUNDS_TO_KILOGRAMS * INCHES_TO_MILLIMETERS;

export function normalizeSignedZero(value: number): number {
  return Object.is(value, -0) ? 0 : value;
}

export function validateMeasurementUnits(
  units: MeasurementUnits
): CalculationIssue | null {
  const raw = units as {
    weight?: unknown;
    arm?: unknown;
    moment?: unknown;
    system?: unknown;
  };
  const isImperial =
    raw.system === "imperial" &&
    raw.weight === "lb" &&
    raw.arm === "in" &&
    raw.moment === "lb-in";
  const isMetric =
    raw.system === "metric" &&
    raw.weight === "kg" &&
    raw.arm === "mm" &&
    raw.moment === "kg-mm";

  if (!isImperial && !isMetric) {
    return {
      code: "unit_mismatch",
      field: "units",
      message: `Unsupported or inconsistent measurement unit configuration (${String(raw.weight)} / ${String(raw.arm)} / ${String(raw.moment)}). Supported coherent systems are lb/in/lb-in (imperial) and kg/mm/kg-mm (metric).`,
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

export function convertMoment(
  value: number,
  from: MomentUnit,
  to: MomentUnit
): number | null {
  if (!Number.isFinite(value)) {
    return null;
  }
  if (from === to) {
    return normalizeSignedZero(value);
  }
  const converted =
    from === "lb-in"
      ? value * POUND_INCHES_TO_KILOGRAM_MILLIMETERS
      : value / POUND_INCHES_TO_KILOGRAM_MILLIMETERS;
  return Number.isFinite(converted) ? normalizeSignedZero(converted) : null;
}
