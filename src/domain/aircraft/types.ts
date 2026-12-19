export type MeasurementSystem = "imperial" | "metric";
export type WeightUnit = "lb" | "kg";
export type ArmUnit = "in" | "mm";
export type MomentUnit = "lb-in" | "kg-mm";

export type MeasurementUnits =
  | {
      system: "imperial";
      weight: "lb";
      arm: "in";
      moment: "lb-in";
    }
  | {
      system: "metric";
      weight: "kg";
      arm: "mm";
      moment: "kg-mm";
    };

export const IMPERIAL_UNITS: MeasurementUnits = {
  system: "imperial",
  weight: "lb",
  arm: "in",
  moment: "lb-in",
} as const;

export const METRIC_UNITS: MeasurementUnits = {
  system: "metric",
  weight: "kg",
  arm: "mm",
  moment: "kg-mm",
} as const;

export type AircraftCategory =
  "single_engine" | "multi_engine" | "utility_cargo" | "helicopter" | "other";

export const AIRCRAFT_CATEGORY_LABELS: Record<AircraftCategory, string> = {
  single_engine: "Single-Engine Piston/Turboprop",
  multi_engine: "Multi-Engine",
  utility_cargo: "Utility / Light Cargo",
  helicopter: "Rotorcraft / Helicopter",
  other: "Other Aircraft",
};

export type DataClassification = "demonstration" | "user_documented";

export type DataValidationStatus =
  "demo_synthetic" | "source_referenced" | "incomplete_source_data";

export interface SourceReference {
  documentTitle: string;
  issuingAuthority: string;
  revisionOrDate: string;
  pageOrSection: string;
  aircraftModelVariant: string;
  applicabilityNotes?: string;
}

export type StationCategory = "seat" | "baggage" | "cargo" | "fuel" | "other";

export const STATION_CATEGORY_LABELS: Record<StationCategory, string> = {
  seat: "Passenger / Crew Seat",
  baggage: "Baggage Compartment",
  cargo: "Cargo Zone",
  fuel: "Fuel Tank",
  other: "Other Load",
};

export interface LoadingStation {
  id: string;
  name: string;
  category: StationCategory;
  arm: number;
  maxWeight?: number;
  notes?: string;
  layoutSlot?: string;
}

export interface WeightLimits {
  maxRampWeight?: number;
  maxTakeoffWeight?: number;
  maxLandingWeight?: number;
  maxZeroFuelWeight?: number;
}

export interface CgEnvelopeVertex {
  cg: number;
  weight: number;
}

export interface CgEnvelopeDefinition {
  id: string;
  name: string;
  applicableConditions?: string;
  vertices: CgEnvelopeVertex[];
}

export type EmptyInputMode = "arm" | "moment";

export interface AircraftProfile {
  id: string;
  name: string;
  variantOrModel: string;
  category: AircraftCategory;
  dataClassification: DataClassification;
  validationStatus: DataValidationStatus;
  dataRevision: string;
  units: MeasurementUnits;
  datumDescription: string;
  emptyWeight: number;
  emptyInputMode: EmptyInputMode;
  emptyArm?: number;
  emptyMoment?: number;
  weightLimits: WeightLimits;
  stations: LoadingStation[];
  cgEnvelopes: CgEnvelopeDefinition[];
  sourceReference?: SourceReference;
  demoNotice?: string;
  notes?: string;
}
