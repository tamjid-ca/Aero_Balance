import { describe, expect, it } from "vitest";
import { createDemoAircraftProfile } from "@/domain/aircraft";
import {
  LoadingConfigurationSchema,
  LoadingItemSchema,
  addLoadingItem,
  createLoadingConfiguration,
  createZeroedItemsForProfile,
  removeLoadingItem,
  toggleLoadingItem,
  updateLoadingItem,
  type LoadingItem,
} from "@/domain/loading";

describe("loading domain models and immutable operations", () => {
  it("creates zeroed loading items matching each configured aircraft station", () => {
    const demo = createDemoAircraftProfile();
    const items = createZeroedItemsForProfile(demo);

    expect(items).toHaveLength(demo.stations.length);
    expect(items.every((item) => item.weight === 0 && item.enabled)).toBe(true);
    expect(items.every((item) => item.weightUnit === demo.units.weight)).toBe(true);

    const config = createLoadingConfiguration("cfg-1", "Empty Baseline", demo, items);
    expect(LoadingConfigurationSchema.safeParse(config).success).toBe(true);
  });

  it("validates custom-arm items and rejects missing customArm or negative weights", () => {
    const validCustom: LoadingItem = {
      id: "custom-1",
      label: "Calibration Ballast",
      category: "other",
      stationId: null,
      customArm: -10,
      weight: 25,
      weightUnit: "lb",
      armUnit: "in",
      enabled: true,
    };
    expect(LoadingItemSchema.safeParse(validCustom).success).toBe(true);

    const missingArm = { ...validCustom, customArm: undefined };
    expect(LoadingItemSchema.safeParse(missingArm).success).toBe(false);

    const negativeWeight = { ...validCustom, weight: -1 };
    expect(LoadingItemSchema.safeParse(negativeWeight).success).toBe(false);

    const nanWeight = { ...validCustom, weight: Number.NaN };
    expect(LoadingItemSchema.safeParse(nanWeight).success).toBe(false);
  });

  it("adds, updates, toggles, and removes items without mutating input arrays", () => {
    const initial: LoadingItem[] = [
      {
        id: "item-1",
        label: "Pilot",
        category: "seat",
        stationId: "front-seats",
        weight: 170,
        weightUnit: "lb",
        enabled: true,
      },
    ];

    const added = addLoadingItem(initial, {
      id: "item-2",
      label: "Bag",
      category: "baggage",
      stationId: "aft-baggage",
      weight: 30,
      weightUnit: "lb",
      enabled: true,
    });
    expect(initial).toHaveLength(1);
    expect(added).toHaveLength(2);

    const updated = updateLoadingItem(added, "item-2", { weight: 45 });
    expect(added[1]?.weight).toBe(30);
    expect(updated[1]?.weight).toBe(45);

    const toggled = toggleLoadingItem(updated, "item-2");
    expect(toggled[1]?.enabled).toBe(false);

    const removed = removeLoadingItem(toggled, "item-1");
    expect(removed).toHaveLength(1);
    expect(removed[0]?.id).toBe("item-2");
  });
});
