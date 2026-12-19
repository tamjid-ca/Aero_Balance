import type { AircraftProfile, EmptyInputMode } from "@/domain/aircraft";
import type { WeightAndBalanceResult } from "@/domain/calculations";
import type { LoadingEvaluationResult } from "@/domain/envelope";
import type { LoadingItem } from "@/domain/loading";

export interface ScenarioBaselineOverride {
  emptyWeight: number;
  emptyInputMode: EmptyInputMode;
  emptyArm?: number;
  emptyMoment?: number;
}

export interface LoadingScenario {
  id: string;
  name: string;
  description?: string;
  aircraftProfileId: string;
  selectedEnvelopeId?: string;
  baselineOverride: ScenarioBaselineOverride | null;
  items: LoadingItem[];
  isDemoPreset?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ScenarioEvaluationSnapshot {
  scenario: LoadingScenario;
  profileFound: boolean;
  effectiveProfile: AircraftProfile | null;
  calculation: WeightAndBalanceResult | null;
  evaluation: LoadingEvaluationResult | null;
}

export interface ScenarioStationDelta {
  stationId: string;
  stationName: string;
  arm: number;
  baselineWeight: number;
  targetWeight: number;
  weightDelta: number;
}

export interface ScenarioComparisonStatusDiff {
  calculationChanged: boolean;
  weightLimitsChanged: boolean;
  cgEnvelopeChanged: boolean;
}

export interface ScenarioComparisonEntry {
  scenario: LoadingScenario;
  snapshot: ScenarioEvaluationSnapshot;
  isBaseline: boolean;
  compatible: boolean;
  incompatibilityReason?: string;
  weightDelta: number | null;
  momentDelta: number | null;
  cgDelta: number | null;
  zeroFuelWeightDelta: number | null;
  zeroFuelCgDelta: number | null;
  stationDeltas: ScenarioStationDelta[];
  statusDiff: ScenarioComparisonStatusDiff;
}

export interface ScenarioComparisonResult {
  baseline: ScenarioEvaluationSnapshot;
  entries: ScenarioComparisonEntry[];
}
