"use client";

import * as React from "react";
import { IMPERIAL_UNITS, type MeasurementUnits } from "@/domain/aircraft";
import {
  convertArmForDisplay,
  convertInputArmToNative,
  convertInputMomentToNative,
  convertInputWeightToNative,
  convertMomentForDisplay,
  convertWeightForDisplay,
  formatArm,
  formatCg,
  formatMoment,
  formatSignedDelta,
  formatWeight,
} from "@/domain/calculations";
import { useDisplayPreferences } from "@/components/providers/settings-provider";

function roundEditableIfConverted(
  value: number | null | undefined,
  wasConverted: boolean,
  maxDecimals: number
): number | undefined {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return undefined;
  }
  if (!wasConverted) {
    return value;
  }
  const factor = 10 ** maxDecimals;
  return Math.round(value * factor) / factor;
}

export function useUnitFormatters(nativeUnits: MeasurementUnits = IMPERIAL_UNITS) {
  const {
    unitSystem,
    displayUnits,
    weightPrecisionDecimals,
    cgPrecisionDecimals,
    momentDecimals,
    showZeroFuelOnEnvelope,
  } = useDisplayPreferences();

  return React.useMemo(() => {
    const isConverted = nativeUnits.system !== displayUnits.system;

    return {
      unitSystem,
      nativeUnits,
      displayUnits,
      isConverted,
      weightUnit: displayUnits.weight,
      armUnit: displayUnits.arm,
      momentUnit: displayUnits.moment,
      weightDecimals: weightPrecisionDecimals,
      cgDecimals: cgPrecisionDecimals,
      momentDecimals,
      showZeroFuelOnEnvelope,

      formatWeight(
        value: number | null | undefined,
        options?: { includeUnit?: boolean; decimals?: number; fallback?: string }
      ): string {
        const converted = convertWeightForDisplay(
          value,
          nativeUnits.weight,
          unitSystem
        );
        return formatWeight(
          converted,
          options?.includeUnit === false ? undefined : displayUnits.weight,
          options?.decimals ?? weightPrecisionDecimals,
          options?.fallback ?? "—"
        );
      },

      formatArm(
        value: number | null | undefined,
        options?: { includeUnit?: boolean; decimals?: number; fallback?: string }
      ): string {
        const converted = convertArmForDisplay(value, nativeUnits.arm, unitSystem);
        return formatArm(
          converted,
          options?.includeUnit === false ? undefined : displayUnits.arm,
          options?.decimals ?? cgPrecisionDecimals,
          options?.fallback ?? "—"
        );
      },

      formatCg(
        value: number | null | undefined,
        options?: { includeUnit?: boolean; decimals?: number; fallback?: string }
      ): string {
        const converted = convertArmForDisplay(value, nativeUnits.arm, unitSystem);
        return formatCg(
          converted,
          options?.includeUnit === false ? undefined : displayUnits.arm,
          options?.decimals ?? cgPrecisionDecimals,
          options?.fallback ?? "—"
        );
      },

      formatMoment(
        value: number | null | undefined,
        options?: { includeUnit?: boolean; decimals?: number; fallback?: string }
      ): string {
        const converted = convertMomentForDisplay(
          value,
          nativeUnits.moment,
          unitSystem
        );
        return formatMoment(
          converted,
          options?.includeUnit === false ? undefined : displayUnits.moment,
          options?.decimals ?? momentDecimals,
          options?.fallback ?? "—"
        );
      },

      formatWeightDelta(
        value: number | null | undefined,
        options?: { includeUnit?: boolean; decimals?: number; fallback?: string }
      ): string {
        const converted = convertWeightForDisplay(
          value,
          nativeUnits.weight,
          unitSystem
        );
        return formatSignedDelta(
          converted,
          options?.includeUnit === false ? undefined : displayUnits.weight,
          options?.decimals ?? weightPrecisionDecimals,
          options?.fallback ?? "—"
        );
      },

      formatCgDelta(
        value: number | null | undefined,
        options?: { includeUnit?: boolean; decimals?: number; fallback?: string }
      ): string {
        const converted = convertArmForDisplay(value, nativeUnits.arm, unitSystem);
        return formatSignedDelta(
          converted,
          options?.includeUnit === false ? undefined : displayUnits.arm,
          options?.decimals ?? cgPrecisionDecimals,
          options?.fallback ?? "—"
        );
      },

      formatMomentDelta(
        value: number | null | undefined,
        options?: { includeUnit?: boolean; decimals?: number; fallback?: string }
      ): string {
        const converted = convertMomentForDisplay(
          value,
          nativeUnits.moment,
          unitSystem
        );
        return formatSignedDelta(
          converted,
          options?.includeUnit === false ? undefined : displayUnits.moment,
          options?.decimals ?? momentDecimals,
          options?.fallback ?? "—"
        );
      },

      convertWeightToDisplay(value: number | null | undefined): number | null {
        return convertWeightForDisplay(value, nativeUnits.weight, unitSystem);
      },

      convertArmToDisplay(value: number | null | undefined): number | null {
        return convertArmForDisplay(value, nativeUnits.arm, unitSystem);
      },

      toInputWeight(value: number | undefined): number | undefined {
        const converted = convertWeightForDisplay(
          value,
          nativeUnits.weight,
          unitSystem
        );
        return roundEditableIfConverted(converted, isConverted, 2);
      },

      fromInputWeight(displayed: number | undefined): number | undefined {
        if (displayed === undefined || Number.isNaN(displayed)) {
          return displayed;
        }
        return (
          convertInputWeightToNative(displayed, unitSystem, nativeUnits.weight) ??
          Number.NaN
        );
      },

      toInputArm(value: number | undefined): number | undefined {
        const converted = convertArmForDisplay(value, nativeUnits.arm, unitSystem);
        return roundEditableIfConverted(
          converted,
          isConverted,
          displayUnits.arm === "mm" ? 1 : 2
        );
      },

      fromInputArm(displayed: number | undefined): number | undefined {
        if (displayed === undefined || Number.isNaN(displayed)) {
          return displayed;
        }
        return (
          convertInputArmToNative(displayed, unitSystem, nativeUnits.arm) ?? Number.NaN
        );
      },

      toInputMoment(value: number | undefined): number | undefined {
        const converted = convertMomentForDisplay(
          value,
          nativeUnits.moment,
          unitSystem
        );
        return roundEditableIfConverted(converted, isConverted, 0);
      },

      fromInputMoment(displayed: number | undefined): number | undefined {
        if (displayed === undefined || Number.isNaN(displayed)) {
          return displayed;
        }
        return (
          convertInputMomentToNative(displayed, unitSystem, nativeUnits.moment) ??
          Number.NaN
        );
      },
    };
  }, [
    unitSystem,
    nativeUnits,
    displayUnits,
    weightPrecisionDecimals,
    cgPrecisionDecimals,
    momentDecimals,
    showZeroFuelOnEnvelope,
  ]);
}
