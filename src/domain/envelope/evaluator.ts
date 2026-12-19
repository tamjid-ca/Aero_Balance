import type { AircraftProfile } from "@/domain/aircraft";
import { formatWeight, type WeightAndBalanceResult } from "@/domain/calculations";
import { evaluatePointAgainstEnvelope } from "./geometry";
import {
  ENVELOPE_EPSILON,
  type CalculationEvaluationState,
  type EnvelopeEvaluationStatus,
  type EvaluationReason,
  type LoadingEvaluationResult,
  type SourceDataEvaluationStatus,
  type WeightLimitEvaluationStatus,
  type WeightLimitItemCheck,
} from "./types";

export interface EvaluateOptions {
  selectedEnvelopeId?: string;
  epsilon?: number;
}

function resolveSourceDataState(profile: AircraftProfile): SourceDataEvaluationStatus {
  if (profile.dataClassification === "demonstration") {
    return "demonstration_synthetic";
  }
  if (
    profile.validationStatus === "source_referenced" &&
    profile.sourceReference !== undefined &&
    profile.sourceReference.documentTitle.trim().length > 0 &&
    profile.sourceReference.issuingAuthority.trim().length > 0
  ) {
    return "source_referenced";
  }
  return "incomplete_source_data";
}

function evaluateSingleWeightLimit(
  id: WeightLimitItemCheck["id"],
  label: string,
  actualWeight: number | null,
  maxWeight: number | undefined,
  unit: string,
  epsilon: number,
  noteSuffix = ""
): WeightLimitItemCheck {
  if (maxWeight === undefined) {
    return {
      id,
      label,
      actualWeight,
      maxWeight: null,
      status: "not_configured",
      margin: null,
      detail: `${label} is not configured on this profile.`,
    };
  }

  if (actualWeight === null || !Number.isFinite(actualWeight)) {
    return {
      id,
      label,
      actualWeight: null,
      maxWeight,
      status: "not_evaluated",
      margin: null,
      detail: `${label} cannot be evaluated without a valid calculated weight.`,
    };
  }

  const margin = maxWeight - actualWeight;
  if (actualWeight > maxWeight + epsilon) {
    const excess = actualWeight - maxWeight;
    return {
      id,
      label,
      actualWeight,
      maxWeight,
      status: "exceeded",
      margin,
      detail: `${label} exceeded: ${formatWeight(actualWeight, unit, 1)} > ${formatWeight(maxWeight, unit, 1)} (over by ${formatWeight(excess, unit, 1)})${noteSuffix}.`,
    };
  }

  return {
    id,
    label,
    actualWeight,
    maxWeight,
    status: "within",
    margin,
    detail: `Within ${label}: ${formatWeight(actualWeight, unit, 1)} / ${formatWeight(maxWeight, unit, 1)} (${formatWeight(Math.max(0, margin), unit, 1)} margin)${noteSuffix}.`,
  };
}

/**
 * Evaluates a WeightAndBalanceResult against an AircraftProfile's configured weight limits
 * and polygonal CG envelopes while keeping calculation, weight, envelope, and source-data
 * states strictly independent. Missing or unreferenced limits never yield a false pass.
 */
export function evaluateWeightAndBalance(
  profile: AircraftProfile,
  calcResult: WeightAndBalanceResult,
  options: EvaluateOptions = {}
): LoadingEvaluationResult {
  const epsilon = options.epsilon ?? ENVELOPE_EPSILON;
  const sourceDataState = resolveSourceDataState(profile);
  const reasons: EvaluationReason[] = [];

  if (sourceDataState === "demonstration_synthetic") {
    reasons.push({
      category: "source_data",
      severity: "info",
      message:
        "Evaluation uses fictional demonstration aircraft limits — strictly for educational simulation, not operational flight release.",
    });
  } else if (sourceDataState === "incomplete_source_data") {
    reasons.push({
      category: "source_data",
      severity: "caution",
      message:
        "Profile lacks complete traceable POH/AFM source metadata; operating limit compliance cannot be certified or assumed valid.",
    });
  }

  const calculationState: CalculationEvaluationState =
    calcResult.status === "valid" ? "completed" : calcResult.status;

  const totalWeight = calcResult.totalWeight;
  const cg = calcResult.cg;

  if (calcResult.status !== "valid" || totalWeight === null || cg === null) {
    for (const issue of calcResult.issues) {
      reasons.push({
        category: "calculation",
        severity: "danger",
        message: issue.message,
      });
    }

    return {
      calculationState,
      weightLimitsState: "not_evaluated",
      cgEnvelopeState: "not_evaluated",
      sourceDataState,
      weightChecks: [],
      stationExceedances: [],
      envelopeResults: [],
      primaryEnvelopeResult: null,
      zeroFuelEnvelopeStatus: "not_evaluated",
      reasons,
    };
  }

  // Enforce non-fabrication/traceability safeguard: user profiles lacking source metadata
  // cannot return compliant limit evaluations even if raw limit numbers exist on an object.
  const canEvaluateOperationalLimits = sourceDataState !== "incomplete_source_data";

  if (!canEvaluateOperationalLimits) {
    return {
      calculationState,
      weightLimitsState: "unavailable",
      cgEnvelopeState: "unavailable",
      sourceDataState,
      weightChecks: [],
      stationExceedances: [],
      envelopeResults: [],
      primaryEnvelopeResult: null,
      zeroFuelEnvelopeStatus: "unavailable",
      reasons: [
        ...reasons,
        {
          category: "weight_limit",
          severity: "caution",
          message:
            "Weight limit evaluation unavailable until required POH/AFM source metadata is supplied.",
        },
        {
          category: "cg_envelope",
          severity: "caution",
          message:
            "CG envelope evaluation unavailable until required POH/AFM source metadata is supplied.",
        },
      ],
    };
  }

  // 1. Independent Weight Limits Evaluation
  const weightChecks: WeightLimitItemCheck[] = [
    evaluateSingleWeightLimit(
      "maxRampWeight",
      "Max Ramp Weight",
      calcResult.totalWeight,
      profile.weightLimits.maxRampWeight,
      profile.units.weight,
      epsilon
    ),
    evaluateSingleWeightLimit(
      "maxTakeoffWeight",
      "Max Takeoff Weight",
      calcResult.totalWeight,
      profile.weightLimits.maxTakeoffWeight,
      profile.units.weight,
      epsilon
    ),
    evaluateSingleWeightLimit(
      "maxLandingWeight",
      "Max Landing Weight",
      calcResult.totalWeight,
      profile.weightLimits.maxLandingWeight,
      profile.units.weight,
      epsilon,
      " (checked against current loaded weight)"
    ),
    evaluateSingleWeightLimit(
      "maxZeroFuelWeight",
      "Max Zero-Fuel Weight",
      calcResult.zeroFuelWeight,
      profile.weightLimits.maxZeroFuelWeight,
      profile.units.weight,
      epsilon
    ),
  ];

  const stationExceedances = calcResult.stationTotals.filter(
    (s) => s.maxWeight !== undefined && s.totalWeight > s.maxWeight + epsilon
  );

  const hasAnyStationLimits = calcResult.stationTotals.some(
    (s) => s.maxWeight !== undefined
  );
  const configuredOverallLimits = weightChecks.filter(
    (check) => check.status !== "not_configured"
  );

  let weightLimitsState: WeightLimitEvaluationStatus;
  if (configuredOverallLimits.length === 0 && !hasAnyStationLimits) {
    weightLimitsState = "unavailable";
    reasons.push({
      category: "weight_limit",
      severity: "caution",
      message:
        "No maximum aircraft or station weight limits are configured on this profile (Cannot Evaluate).",
    });
  } else {
    const exceededOverall = configuredOverallLimits.filter(
      (check) => check.status === "exceeded"
    );
    if (exceededOverall.length > 0 || stationExceedances.length > 0) {
      weightLimitsState = "exceeds_limits";
      for (const check of exceededOverall) {
        reasons.push({
          category: "weight_limit",
          severity: "danger",
          message: check.detail,
        });
      }
      for (const station of stationExceedances) {
        const excess =
          station.maxWeight !== undefined ? station.totalWeight - station.maxWeight : 0;
        reasons.push({
          category: "weight_limit",
          severity: "danger",
          message: `Station "${station.stationName}" weight (${formatWeight(station.totalWeight, profile.units.weight, 1)}) exceeds station limit (${formatWeight(station.maxWeight, profile.units.weight, 1)}) by ${formatWeight(excess, profile.units.weight, 1)}.`,
        });
      }
    } else {
      weightLimitsState = "within_limits";
      reasons.push({
        category: "weight_limit",
        severity: "success",
        message: "All configured aircraft and station weight limits are satisfied.",
      });
    }
  }

  // 2. Independent Polygonal CG Envelope Evaluation
  const envelopeResults = profile.cgEnvelopes.map((envelope) =>
    evaluatePointAgainstEnvelope(
      envelope,
      { cg, weight: totalWeight },
      profile.units,
      epsilon
    )
  );

  const primaryEnvelopeResult =
    (options.selectedEnvelopeId
      ? envelopeResults.find((res) => res.envelopeId === options.selectedEnvelopeId)
      : undefined) ??
    envelopeResults[0] ??
    null;

  let cgEnvelopeState: EnvelopeEvaluationStatus;
  if (!primaryEnvelopeResult || primaryEnvelopeResult.status === "unavailable") {
    cgEnvelopeState = "unavailable";
    reasons.push({
      category: "cg_envelope",
      severity: "caution",
      message:
        primaryEnvelopeResult?.reasons[0] ??
        "No valid CG envelope polygon is configured for this profile (Cannot Evaluate).",
    });
  } else if (primaryEnvelopeResult.status === "inside") {
    cgEnvelopeState = "inside_envelope";
    for (const msg of primaryEnvelopeResult.reasons) {
      reasons.push({
        category: "cg_envelope",
        severity: "success",
        message: msg,
      });
    }
  } else {
    cgEnvelopeState = "outside_envelope";
    for (const msg of primaryEnvelopeResult.reasons) {
      reasons.push({
        category: "cg_envelope",
        severity: "danger",
        message: msg,
      });
    }
  }

  // 3. Optional Zero-Fuel CG envelope check against primary envelope
  let zeroFuelEnvelopeStatus: LoadingEvaluationResult["zeroFuelEnvelopeStatus"] =
    "unavailable";
  const primaryDefinition = primaryEnvelopeResult
    ? profile.cgEnvelopes.find((env) => env.id === primaryEnvelopeResult.envelopeId)
    : undefined;

  if (
    primaryDefinition &&
    primaryEnvelopeResult?.geometryValid &&
    calcResult.zeroFuelCg !== null &&
    calcResult.zeroFuelWeight !== null
  ) {
    const zfwCheck = evaluatePointAgainstEnvelope(
      primaryDefinition,
      { cg: calcResult.zeroFuelCg, weight: calcResult.zeroFuelWeight },
      profile.units,
      epsilon
    );
    zeroFuelEnvelopeStatus = zfwCheck.status;
  }

  return {
    calculationState,
    weightLimitsState,
    cgEnvelopeState,
    sourceDataState,
    weightChecks,
    stationExceedances,
    envelopeResults,
    primaryEnvelopeResult,
    zeroFuelEnvelopeStatus,
    reasons,
  };
}
