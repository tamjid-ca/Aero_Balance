import type {
  EmptyInputMode,
  MeasurementUnits,
  StationCategory,
} from "@/domain/aircraft";

export type CalculationStatus =
  "valid" | "invalid_input" | "invalid_total_weight" | "unit_mismatch";

export type CalculationIssueCode =
  | "invalid_empty_weight"
  | "invalid_empty_baseline"
  | "invalid_total_weight"
  | "invalid_item_weight"
  | "invalid_item_arm"
  | "unknown_station"
  | "unit_mismatch"
  | "non_finite_result";

export interface CalculationIssue {
  code: CalculationIssueCode;
  itemId?: string;
  field?: string;
  message: string;
}

export interface EmptyAircraftInput {
  emptyWeight: number;
  emptyInputMode: EmptyInputMode;
  emptyArm?: number;
  emptyMoment?: number;
  units: MeasurementUnits;
}

export interface ItemCalculationResult {
  id: string;
  label: string;
  category: StationCategory;
  stationId: string | null;
  stationName?: string;
  enabled: boolean;
  weight: number;
  effectiveWeight: number;
  arm: number;
  moment: number;
  stationMaxWeight?: number;
  exceedsItemStationLimit: boolean;
}

export interface StationSubtotalResult {
  stationId: string;
  stationName: string;
  category: StationCategory;
  arm: number;
  totalWeight: number;
  totalMoment: number;
  maxWeight?: number;
  exceedsMaxWeight: boolean;
}

export interface WeightAndBalanceResult {
  status: CalculationStatus;
  units: MeasurementUnits;
  emptyWeight: number | null;
  emptyArm: number | null;
  emptyMoment: number | null;
  additionalWeight: number | null;
  additionalMoment: number | null;
  fuelWeight: number | null;
  zeroFuelWeight: number | null;
  zeroFuelMoment: number | null;
  zeroFuelCg: number | null;
  totalWeight: number | null;
  totalMoment: number | null;
  cg: number | null;
  items: ItemCalculationResult[];
  stationTotals: StationSubtotalResult[];
  issues: CalculationIssue[];
}

export interface LoadingDeltaResult {
  before: WeightAndBalanceResult;
  after: WeightAndBalanceResult;
  weightDelta: number | null;
  momentDelta: number | null;
  cgDelta: number | null;
}
