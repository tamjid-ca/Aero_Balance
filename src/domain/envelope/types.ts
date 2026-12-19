import type { StationSubtotalResult } from "@/domain/calculations";

export const ENVELOPE_EPSILON = 1e-9;

export interface EnvelopePoint {
  cg: number;
  weight: number;
}

export interface EnvelopeGeometryValidation {
  valid: boolean;
  area: number;
  minCg: number | null;
  maxCg: number | null;
  minWeight: number | null;
  maxWeight: number | null;
  reason?: string;
}

export interface PolygonContainmentResult {
  inside: boolean;
  onBoundary: boolean;
}

export interface CgHorizontalInterval {
  minCg: number;
  maxCg: number;
}

export interface EnvelopeBoundaryBoundsAtWeight {
  withinWeightRange: boolean;
  forwardCg: number | null;
  aftCg: number | null;
  intervals: CgHorizontalInterval[];
}

export type WeightLimitCheckStatus =
  "within" | "exceeded" | "not_configured" | "not_evaluated";

export interface WeightLimitItemCheck {
  id: "maxRampWeight" | "maxTakeoffWeight" | "maxLandingWeight" | "maxZeroFuelWeight";
  label: string;
  actualWeight: number | null;
  maxWeight: number | null;
  status: WeightLimitCheckStatus;
  /** Positive means remaining margin; negative means overweight exceedance. */
  margin: number | null;
  detail: string;
}

export type CalculationEvaluationState =
  "completed" | "invalid_input" | "invalid_total_weight" | "unit_mismatch";

export type WeightLimitEvaluationStatus =
  "within_limits" | "exceeds_limits" | "unavailable" | "not_evaluated";

export type EnvelopeEvaluationStatus =
  "inside_envelope" | "outside_envelope" | "unavailable" | "not_evaluated";

export type SourceDataEvaluationStatus =
  "demonstration_synthetic" | "source_referenced" | "incomplete_source_data";

export interface SingleEnvelopeCheckResult {
  envelopeId: string;
  envelopeName: string;
  applicableConditions?: string;
  status: "inside" | "outside" | "unavailable";
  onBoundary: boolean;
  geometryValid: boolean;
  minCg: number | null;
  maxCg: number | null;
  minWeight: number | null;
  maxWeight: number | null;
  boundsAtCurrentWeight: EnvelopeBoundaryBoundsAtWeight | null;
  reasons: string[];
}

export interface EvaluationReason {
  category: "calculation" | "weight_limit" | "cg_envelope" | "source_data";
  severity: "info" | "success" | "caution" | "danger";
  message: string;
}

export interface LoadingEvaluationResult {
  calculationState: CalculationEvaluationState;
  weightLimitsState: WeightLimitEvaluationStatus;
  cgEnvelopeState: EnvelopeEvaluationStatus;
  sourceDataState: SourceDataEvaluationStatus;
  weightChecks: WeightLimitItemCheck[];
  stationExceedances: StationSubtotalResult[];
  envelopeResults: SingleEnvelopeCheckResult[];
  primaryEnvelopeResult: SingleEnvelopeCheckResult | null;
  zeroFuelEnvelopeStatus: "inside" | "outside" | "unavailable" | "not_evaluated";
  reasons: EvaluationReason[];
}
