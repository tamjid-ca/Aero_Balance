export {
  ENVELOPE_EPSILON,
  type CalculationEvaluationState,
  type CgHorizontalInterval,
  type EnvelopeBoundaryBoundsAtWeight,
  type EnvelopeEvaluationStatus,
  type EnvelopeGeometryValidation,
  type EnvelopePoint,
  type EvaluationReason,
  type LoadingEvaluationResult,
  type PolygonContainmentResult,
  type SingleEnvelopeCheckResult,
  type SourceDataEvaluationStatus,
  type WeightLimitCheckStatus,
  type WeightLimitEvaluationStatus,
  type WeightLimitItemCheck,
} from "./types";
export {
  evaluatePointAgainstEnvelope,
  findEnvelopeCgIntervalsAtWeight,
  isPointInsidePolygon,
  isPointOnSegment,
  validateEnvelopePolygon,
} from "./geometry";
export { evaluateWeightAndBalance, type EvaluateOptions } from "./evaluator";
