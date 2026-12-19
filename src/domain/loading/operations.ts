import type { AircraftProfile } from "@/domain/aircraft";
import type { LoadingConfiguration, LoadingItem } from "./types";

/**
 * Generates an initial zeroed loading item per configured station so learners
 * can enter weights cleanly without inventing default passenger weights.
 */
export function createZeroedItemsForProfile(profile: AircraftProfile): LoadingItem[] {
  return profile.stations.map((station, index) => ({
    id: `item-${station.id}-${index + 1}`,
    label: station.name,
    category: station.category,
    stationId: station.id,
    weight: 0,
    weightUnit: profile.units.weight,
    armUnit: profile.units.arm,
    enabled: true,
    notes: station.notes,
  }));
}

export function createLoadingConfiguration(
  id: string,
  name: string,
  profile: AircraftProfile,
  items?: readonly LoadingItem[]
): LoadingConfiguration {
  return {
    id,
    name,
    aircraftProfileId: profile.id,
    items: items
      ? items.map((item) => ({ ...item }))
      : createZeroedItemsForProfile(profile),
  };
}

export function addLoadingItem(
  items: readonly LoadingItem[],
  newItem: LoadingItem
): LoadingItem[] {
  return [...items, { ...newItem }];
}

export function updateLoadingItem(
  items: readonly LoadingItem[],
  itemId: string,
  patch: Partial<Omit<LoadingItem, "id">>
): LoadingItem[] {
  return items.map((item) =>
    item.id === itemId ? { ...item, ...patch, id: item.id } : item
  );
}

export function removeLoadingItem(
  items: readonly LoadingItem[],
  itemId: string
): LoadingItem[] {
  return items.filter((item) => item.id !== itemId);
}

export function toggleLoadingItem(
  items: readonly LoadingItem[],
  itemId: string,
  enabled?: boolean
): LoadingItem[] {
  return items.map((item) =>
    item.id === itemId
      ? { ...item, enabled: enabled !== undefined ? enabled : !item.enabled }
      : item
  );
}
