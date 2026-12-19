import {
  IMPERIAL_UNITS,
  METRIC_UNITS,
  type ArmUnit,
  type MeasurementUnits,
  type MomentUnit,
  type WeightUnit,
} from "@/domain/aircraft";
import {
  formatArm,
  formatCg,
  formatMoment,
  formatSignedDelta,
  formatWeight,
} from "./formatters";
import { convertArm, convertMoment, convertWeight } from "./units";

export type DisplayUnitPreference = "imperial_lb_in" | "metric_kg_mm";

export function resolveDisplayUnits(
  preference: DisplayUnitPreference
): MeasurementUnits {
  return preference === "metric_kg_mm" ? METRIC_UNITS : IMPERIAL_UNITS;
}

export function convertWeightForDisplay(
  value: number | null | undefined,
  sourceUnit: WeightUnit,
  preference: DisplayUnitPreference
): number | null {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return null;
  }
  const targetUnits = resolveDisplayUnits(preference);
  return convertWeight(value, sourceUnit, targetUnits.weight);
}

export function convertArmForDisplay(
  value: number | null | undefined,
  sourceUnit: ArmUnit,
  preference: DisplayUnitPreference
): number | null {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return null;
  }
  const targetUnits = resolveDisplayUnits(preference);
  return convertArm(value, sourceUnit, targetUnits.arm);
}

export function convertMomentForDisplay(
  value: number | null | undefined,
  sourceUnit: MomentUnit,
  preference: DisplayUnitPreference
): number | null {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return null;
  }
  const targetUnits = resolveDisplayUnits(preference);
  return convertMoment(value, sourceUnit, targetUnits.moment);
}

export function convertInputWeightToNative(
  displayedValue: number,
  displayPreference: DisplayUnitPreference,
  nativeUnit: WeightUnit
): number | null {
  const displayUnits = resolveDisplayUnits(displayPreference);
  return convertWeight(displayedValue, displayUnits.weight, nativeUnit);
}

export function convertInputArmToNative(
  displayedValue: number,
  displayPreference: DisplayUnitPreference,
  nativeUnit: ArmUnit
): number | null {
  const displayUnits = resolveDisplayUnits(displayPreference);
  return convertArm(displayedValue, displayUnits.arm, nativeUnit);
}

export function convertInputMomentToNative(
  displayedValue: number,
  displayPreference: DisplayUnitPreference,
  nativeUnit: MomentUnit
): number | null {
  const displayUnits = resolveDisplayUnits(displayPreference);
  return convertMoment(displayedValue, displayUnits.moment, nativeUnit);
}

export function formatWeightInPreference(
  value: number | null | undefined,
  sourceUnit: WeightUnit,
  preference: DisplayUnitPreference,
  decimals = 1,
  fallback = "—"
): string {
  const targetUnits = resolveDisplayUnits(preference);
  const converted = convertWeightForDisplay(value, sourceUnit, preference);
  return formatWeight(converted, targetUnits.weight, decimals, fallback);
}

export function formatArmInPreference(
  value: number | null | undefined,
  sourceUnit: ArmUnit,
  preference: DisplayUnitPreference,
  decimals = 2,
  fallback = "—"
): string {
  const targetUnits = resolveDisplayUnits(preference);
  const converted = convertArmForDisplay(value, sourceUnit, preference);
  return formatArm(converted, targetUnits.arm, decimals, fallback);
}

export function formatCgInPreference(
  value: number | null | undefined,
  sourceUnit: ArmUnit,
  preference: DisplayUnitPreference,
  decimals = 2,
  fallback = "—"
): string {
  const targetUnits = resolveDisplayUnits(preference);
  const converted = convertArmForDisplay(value, sourceUnit, preference);
  return formatCg(converted, targetUnits.arm, decimals, fallback);
}

export function formatMomentInPreference(
  value: number | null | undefined,
  sourceUnit: MomentUnit,
  preference: DisplayUnitPreference,
  decimals = 0,
  fallback = "—"
): string {
  const targetUnits = resolveDisplayUnits(preference);
  const converted = convertMomentForDisplay(value, sourceUnit, preference);
  return formatMoment(converted, targetUnits.moment, decimals, fallback);
}

export function formatSignedWeightDeltaInPreference(
  value: number | null | undefined,
  sourceUnit: WeightUnit,
  preference: DisplayUnitPreference,
  decimals = 1,
  fallback = "—"
): string {
  const targetUnits = resolveDisplayUnits(preference);
  const converted = convertWeightForDisplay(value, sourceUnit, preference);
  return formatSignedDelta(converted, targetUnits.weight, decimals, fallback);
}

export function formatSignedCgDeltaInPreference(
  value: number | null | undefined,
  sourceUnit: ArmUnit,
  preference: DisplayUnitPreference,
  decimals = 2,
  fallback = "—"
): string {
  const targetUnits = resolveDisplayUnits(preference);
  const converted = convertArmForDisplay(value, sourceUnit, preference);
  return formatSignedDelta(converted, targetUnits.arm, decimals, fallback);
}

export function formatSignedMomentDeltaInPreference(
  value: number | null | undefined,
  sourceUnit: MomentUnit,
  preference: DisplayUnitPreference,
  decimals = 0,
  fallback = "—"
): string {
  const targetUnits = resolveDisplayUnits(preference);
  const converted = convertMomentForDisplay(value, sourceUnit, preference);
  return formatSignedDelta(converted, targetUnits.moment, decimals, fallback);
}
