import type { AircraftProfile, LoadingStation } from "@/domain/aircraft";
import type { LoadingItem } from "@/domain/loading";
import type {
  CalculationIssue,
  CalculationStatus,
  EmptyAircraftInput,
  ItemCalculationResult,
  LoadingDeltaResult,
  StationSubtotalResult,
  WeightAndBalanceResult,
} from "./types";
import {
  checkLoadingItemUnitCompatibility,
  normalizeSignedZero,
  validateMeasurementUnits,
} from "./units";

/**
 * Neumaier compensated summation reduces IEEE-754 floating-point drift
 * when summing many weights or moments while keeping full double precision.
 */
export function neumaierSum(values: readonly number[]): number {
  let sum = 0;
  let compensation = 0;

  for (const value of values) {
    const tentative = sum + value;
    if (Math.abs(sum) >= Math.abs(value)) {
      compensation += sum - tentative + value;
    } else {
      compensation += value - tentative + sum;
    }
    sum = tentative;
  }

  return normalizeSignedZero(sum + compensation);
}

/**
 * Computes Moment = Weight * Arm.
 * Rejects non-finite inputs or negative weights; preserves signed arms.
 */
export function calculateItemMoment(weight: number, arm: number): number | null {
  if (!Number.isFinite(weight) || weight < 0 || !Number.isFinite(arm)) {
    return null;
  }
  const product = weight * arm;
  if (!Number.isFinite(product)) {
    return null;
  }
  return normalizeSignedZero(product);
}

function buildErrorResult(
  status: Exclude<CalculationStatus, "valid">,
  units: AircraftProfile["units"],
  issues: CalculationIssue[]
): WeightAndBalanceResult {
  return {
    status,
    units,
    emptyWeight: null,
    emptyArm: null,
    emptyMoment: null,
    additionalWeight: null,
    additionalMoment: null,
    fuelWeight: null,
    zeroFuelWeight: null,
    zeroFuelMoment: null,
    zeroFuelCg: null,
    totalWeight: null,
    totalMoment: null,
    cg: null,
    items: [],
    stationTotals: [],
    issues,
  };
}

interface ResolvedEmptyBaseline {
  emptyWeight: number;
  emptyArm: number | null;
  emptyMoment: number;
}

function resolveEmptyBaseline(
  input: EmptyAircraftInput
): { ok: true; value: ResolvedEmptyBaseline } | { ok: false; issue: CalculationIssue } {
  if (!Number.isFinite(input.emptyWeight) || input.emptyWeight < 0) {
    return {
      ok: false,
      issue: {
        code: "invalid_empty_weight",
        field: "emptyWeight",
        message: "Empty weight must be a finite, non-negative number.",
      },
    };
  }

  if (input.emptyInputMode === "arm") {
    if (input.emptyArm === undefined || !Number.isFinite(input.emptyArm)) {
      return {
        ok: false,
        issue: {
          code: "invalid_empty_baseline",
          field: "emptyArm",
          message: "Empty arm must be a finite number when arm mode is selected.",
        },
      };
    }
    const emptyMoment = calculateItemMoment(input.emptyWeight, input.emptyArm);
    if (emptyMoment === null) {
      return {
        ok: false,
        issue: {
          code: "non_finite_result",
          field: "emptyMoment",
          message: "Calculated empty aircraft moment is not finite.",
        },
      };
    }
    return {
      ok: true,
      value: {
        emptyWeight: normalizeSignedZero(input.emptyWeight),
        emptyArm: normalizeSignedZero(input.emptyArm),
        emptyMoment,
      },
    };
  }

  if (input.emptyMoment === undefined || !Number.isFinite(input.emptyMoment)) {
    return {
      ok: false,
      issue: {
        code: "invalid_empty_baseline",
        field: "emptyMoment",
        message: "Empty moment must be a finite number when moment mode is selected.",
      },
    };
  }

  let emptyArm: number | null = null;
  if (input.emptyWeight > 0) {
    const computedArm = input.emptyMoment / input.emptyWeight;
    if (!Number.isFinite(computedArm)) {
      return {
        ok: false,
        issue: {
          code: "non_finite_result",
          field: "emptyArm",
          message: "Calculated empty aircraft arm is not finite.",
        },
      };
    }
    emptyArm = normalizeSignedZero(computedArm);
  }

  return {
    ok: true,
    value: {
      emptyWeight: normalizeSignedZero(input.emptyWeight),
      emptyArm,
      emptyMoment: normalizeSignedZero(input.emptyMoment),
    },
  };
}

/**
 * Core pure calculation engine accepting an explicit baseline and station lookup.
 * Supports empty configurations, zero total weight (guarded safely), signed arms,
 * and unit validation without React or persistence dependencies.
 */
export function calculateFromBaselineAndStations(
  baseline: EmptyAircraftInput,
  stations: readonly LoadingStation[],
  items: readonly LoadingItem[]
): WeightAndBalanceResult {
  const unitIssue = validateMeasurementUnits(baseline.units);
  if (unitIssue) {
    return buildErrorResult("unit_mismatch", baseline.units, [unitIssue]);
  }

  const issues: CalculationIssue[] = [];
  const emptyResolved = resolveEmptyBaseline(baseline);
  if (!emptyResolved.ok) {
    issues.push(emptyResolved.issue);
  }

  const stationMap = new Map<string, LoadingStation>();
  for (const station of stations) {
    stationMap.set(station.id, station);
  }

  const resolvedItems: ItemCalculationResult[] = [];
  const stationAggregates = new Map<
    string,
    { station: LoadingStation; totalWeight: number[]; totalMoment: number[] }
  >();

  for (const station of stations) {
    stationAggregates.set(station.id, {
      station,
      totalWeight: [],
      totalMoment: [],
    });
  }

  for (const item of items) {
    const itemUnitIssue = checkLoadingItemUnitCompatibility(item, baseline.units);
    if (itemUnitIssue) {
      issues.push(itemUnitIssue);
      continue;
    }

    if (!Number.isFinite(item.weight) || item.weight < 0) {
      issues.push({
        code: "invalid_item_weight",
        itemId: item.id,
        field: "weight",
        message: `Weight for "${item.label}" must be a finite number greater than or equal to zero.`,
      });
      continue;
    }

    let resolvedArm: number | undefined;
    let resolvedStation: LoadingStation | undefined;

    if (item.stationId !== null) {
      resolvedStation = stationMap.get(item.stationId);
      if (!resolvedStation) {
        issues.push({
          code: "unknown_station",
          itemId: item.id,
          field: "stationId",
          message: `Station "${item.stationId}" for item "${item.label}" does not exist on the selected aircraft profile.`,
        });
        continue;
      }
      resolvedArm = resolvedStation.arm;
    } else {
      resolvedArm = item.customArm;
    }

    if (resolvedArm === undefined || !Number.isFinite(resolvedArm)) {
      issues.push({
        code: "invalid_item_arm",
        itemId: item.id,
        field: "arm",
        message: `Arm for "${item.label}" must be a finite number.`,
      });
      continue;
    }

    const effectiveWeight = item.enabled ? normalizeSignedZero(item.weight) : 0;
    const moment = calculateItemMoment(effectiveWeight, resolvedArm);
    if (moment === null) {
      issues.push({
        code: "non_finite_result",
        itemId: item.id,
        message: `Moment for "${item.label}" exceeded finite numeric bounds.`,
      });
      continue;
    }

    const stationMaxWeight = resolvedStation?.maxWeight;
    const exceedsItemStationLimit =
      stationMaxWeight !== undefined && effectiveWeight > stationMaxWeight;

    resolvedItems.push({
      id: item.id,
      label: item.label,
      category: item.category,
      stationId: item.stationId,
      stationName: resolvedStation?.name,
      enabled: item.enabled,
      weight: normalizeSignedZero(item.weight),
      effectiveWeight,
      arm: normalizeSignedZero(resolvedArm),
      moment,
      stationMaxWeight,
      exceedsItemStationLimit,
    });

    if (resolvedStation) {
      const bucket = stationAggregates.get(resolvedStation.id);
      if (bucket) {
        bucket.totalWeight.push(effectiveWeight);
        bucket.totalMoment.push(moment);
      }
    }
  }

  if (issues.length > 0 || !emptyResolved.ok) {
    const hasUnitMismatch = issues.some((issue) => issue.code === "unit_mismatch");
    return buildErrorResult(
      hasUnitMismatch ? "unit_mismatch" : "invalid_input",
      baseline.units,
      issues
    );
  }

  const { emptyWeight, emptyArm, emptyMoment } = emptyResolved.value;

  const additionalWeight = neumaierSum(resolvedItems.map((i) => i.effectiveWeight));
  const additionalMoment = neumaierSum(resolvedItems.map((i) => i.moment));

  const fuelItems = resolvedItems.filter((i) => i.category === "fuel");
  const fuelWeight = neumaierSum(fuelItems.map((i) => i.effectiveWeight));
  const fuelMoment = neumaierSum(fuelItems.map((i) => i.moment));

  const totalWeight = neumaierSum([emptyWeight, additionalWeight]);
  const totalMoment = neumaierSum([emptyMoment, additionalMoment]);

  const zeroFuelWeight = neumaierSum([totalWeight, -fuelWeight]);
  const zeroFuelMoment = neumaierSum([totalMoment, -fuelMoment]);

  if (
    !Number.isFinite(totalWeight) ||
    !Number.isFinite(totalMoment) ||
    !Number.isFinite(zeroFuelWeight) ||
    !Number.isFinite(zeroFuelMoment)
  ) {
    return buildErrorResult("invalid_input", baseline.units, [
      {
        code: "non_finite_result",
        message: "Calculated total weight or moment exceeded finite numeric bounds.",
      },
    ]);
  }

  const stationTotals: StationSubtotalResult[] = Array.from(
    stationAggregates.values()
  ).map(({ station, totalWeight: weights, totalMoment: moments }) => {
    const subtotalWeight = neumaierSum(weights);
    const subtotalMoment = neumaierSum(moments);
    return {
      stationId: station.id,
      stationName: station.name,
      category: station.category,
      arm: normalizeSignedZero(station.arm),
      totalWeight: subtotalWeight,
      totalMoment: subtotalMoment,
      maxWeight: station.maxWeight,
      exceedsMaxWeight:
        station.maxWeight !== undefined && subtotalWeight > station.maxWeight,
    };
  });

  if (totalWeight <= 0) {
    return {
      status: "invalid_total_weight",
      units: baseline.units,
      emptyWeight,
      emptyArm,
      emptyMoment,
      additionalWeight,
      additionalMoment,
      fuelWeight,
      zeroFuelWeight,
      zeroFuelMoment,
      zeroFuelCg: null,
      totalWeight,
      totalMoment,
      cg: null,
      items: resolvedItems,
      stationTotals,
      issues: [
        {
          code: "invalid_total_weight",
          field: "totalWeight",
          message:
            "Total weight must be greater than zero to compute Center of Gravity (CG).",
        },
      ],
    };
  }

  const cg = totalMoment / totalWeight;
  if (!Number.isFinite(cg)) {
    return buildErrorResult("invalid_total_weight", baseline.units, [
      {
        code: "non_finite_result",
        field: "cg",
        message: "Calculated Center of Gravity is not finite.",
      },
    ]);
  }

  const zeroFuelCg =
    zeroFuelWeight > 0 && Number.isFinite(zeroFuelMoment / zeroFuelWeight)
      ? normalizeSignedZero(zeroFuelMoment / zeroFuelWeight)
      : null;

  return {
    status: "valid",
    units: baseline.units,
    emptyWeight,
    emptyArm,
    emptyMoment,
    additionalWeight,
    additionalMoment,
    fuelWeight,
    zeroFuelWeight,
    zeroFuelMoment,
    zeroFuelCg,
    totalWeight,
    totalMoment,
    cg: normalizeSignedZero(cg),
    items: resolvedItems,
    stationTotals,
    issues: [],
  };
}

/**
 * Primary Weight & Balance calculation entry point for an AircraftProfile and loading items.
 */
export function calculateWeightAndBalance(
  profile: AircraftProfile,
  items: readonly LoadingItem[]
): WeightAndBalanceResult {
  return calculateFromBaselineAndStations(
    {
      emptyWeight: profile.emptyWeight,
      emptyInputMode: profile.emptyInputMode,
      emptyArm: profile.emptyArm,
      emptyMoment: profile.emptyMoment,
      units: profile.units,
    },
    profile.stations,
    items
  );
}

/**
 * Computes the effect of adding, removing, or modifying loading items.
 */
export function calculateLoadingDelta(
  profile: AircraftProfile,
  beforeItems: readonly LoadingItem[],
  afterItems: readonly LoadingItem[]
): LoadingDeltaResult {
  const before = calculateWeightAndBalance(profile, beforeItems);
  const after = calculateWeightAndBalance(profile, afterItems);

  if (
    before.status !== "valid" ||
    after.status !== "valid" ||
    before.totalWeight === null ||
    after.totalWeight === null ||
    before.totalMoment === null ||
    after.totalMoment === null ||
    before.cg === null ||
    after.cg === null
  ) {
    return {
      before,
      after,
      weightDelta: null,
      momentDelta: null,
      cgDelta: null,
    };
  }

  return {
    before,
    after,
    weightDelta: normalizeSignedZero(after.totalWeight - before.totalWeight),
    momentDelta: normalizeSignedZero(after.totalMoment - before.totalMoment),
    cgDelta: normalizeSignedZero(after.cg - before.cg),
  };
}
