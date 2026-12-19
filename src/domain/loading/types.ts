import type { StationCategory } from "@/domain/aircraft";

export type SupportedOrFutureWeightUnit = "lb" | "kg";
export type SupportedOrFutureArmUnit = "in" | "mm";

export interface LoadingItem {
  id: string;
  label: string;
  category: StationCategory;
  /**
   * References a LoadingStation.id on the active AircraftProfile,
   * or null when using an explicit custom arm.
   */
  stationId: string | null;
  /**
   * Explicit arm used only when stationId is null (custom load position).
   * When stationId is set, the calculation engine resolves arm from the profile station.
   */
  customArm?: number;
  weight: number;
  weightUnit: SupportedOrFutureWeightUnit;
  armUnit?: SupportedOrFutureArmUnit;
  enabled: boolean;
  notes?: string;
}

export interface LoadingConfiguration {
  id: string;
  name: string;
  aircraftProfileId: string;
  items: LoadingItem[];
  notes?: string;
}
