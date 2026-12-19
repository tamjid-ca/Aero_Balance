import { describe, expect, it } from "vitest";
import {
  createBlankUserProfileTemplate,
  createDemoAircraftProfile,
  type AircraftProfile,
} from "@/domain/aircraft";
import {
  LoadingScenarioSchema,
  addScenarioItem,
  compareScenarios,
  createDemoScenarioPresets,
  createScenario,
  duplicateScenario,
  evaluateScenarioSnapshot,
  removeScenarioItem,
  toggleScenarioItem,
  updateScenario,
  updateScenarioItem,
} from "../index";

describe("domain scenarios operations and comparison", () => {
  it("isolates duplicated and edited scenarios without mutating the source scenario", () => {
    const profile = createDemoAircraftProfile();
    const [balanced] = createDemoScenarioPresets(profile);
    expect(balanced).toBeDefined();
    if (!balanced) return;

    const originalFrontWeight = balanced.items.find(
      (i) => i.stationId === "front-seats"
    )?.weight;
    expect(originalFrontWeight).toBe(340);

    const duplicated = duplicateScenario(balanced, {
      newId: "scen-copy-1",
      name: "Heavy Pilot Variant",
      nowIso: "2026-12-18T00:00:00.000Z",
    });

    expect(duplicated.id).toBe("scen-copy-1");
    expect(duplicated.name).toBe("Heavy Pilot Variant");
    expect(duplicated.isDemoPreset).toBe(false);
    expect(duplicated.items.length).toBe(balanced.items.length);
    expect(duplicated.items[0]).not.toBe(balanced.items[0]);
    expect(duplicated.items[0]?.id).not.toBe(balanced.items[0]?.id);

    const targetItem = duplicated.items.find((i) => i.stationId === "front-seats");
    expect(targetItem).toBeDefined();
    if (!targetItem) return;

    let edited = updateScenarioItem(duplicated, targetItem.id, { weight: 400 });
    edited = toggleScenarioItem(edited, edited.items[0]!.id, false);
    edited = addScenarioItem(edited, {
      id: "extra-cargo",
      label: "Flight Bag",
      category: "baggage",
      stationId: "aft-baggage",
      weight: 25,
      weightUnit: "lb",
      armUnit: "in",
      enabled: true,
    });
    edited = removeScenarioItem(edited, duplicated.items[4]!.id);
    edited = updateScenario(edited, {
      baselineOverride: {
        emptyWeight: 1525,
        emptyInputMode: "arm",
        emptyArm: 40.5,
      },
      description: "Edited isolated variant",
    });

    // Source scenario remains completely untouched.
    expect(balanced.name).toBe("Dual Training — Balanced (Fictional Demo)");
    expect(balanced.baselineOverride).toBeNull();
    expect(balanced.items.length).toBe(5);
    expect(balanced.items.find((i) => i.stationId === "front-seats")?.weight).toBe(340);
    expect(balanced.items.every((i) => i.enabled)).toBe(true);

    // Edited scenario carries independent modifications.
    expect(edited.baselineOverride?.emptyWeight).toBe(1525);
    expect(edited.items.find((i) => i.stationId === "front-seats")?.weight).toBe(400);
    expect(edited.items.some((i) => i.id === "extra-cargo")).toBe(true);
  });

  it("computes exact multi-scenario weights, moments, CG shifts, station deltas, and status diffs", () => {
    const profile = createDemoAircraftProfile();
    const presets = createDemoScenarioPresets(profile);
    expect(presets).toHaveLength(3);

    const balanced = presets[0]!;
    const forward = presets[1]!;
    const aftLoaded = presets[2]!;

    const comparison = compareScenarios(
      balanced,
      [balanced, forward, aftLoaded],
      [profile]
    );

    expect(comparison.baseline.calculation?.status).toBe("valid");
    if (comparison.baseline.calculation?.status !== "valid") return;
    expect(comparison.baseline.calculation.totalWeight).toBe(2130);
    expect(comparison.baseline.calculation.totalMoment).toBe(86340);
    expect(comparison.baseline.calculation.cg).toBeCloseTo(86340 / 2130, 8);
    expect(comparison.baseline.evaluation?.weightLimitsState).toBe("within_limits");
    expect(comparison.baseline.evaluation?.cgEnvelopeState).toBe("inside_envelope");

    const baseEntry = comparison.entries[0]!;
    expect(baseEntry.isBaseline).toBe(true);
    expect(baseEntry.compatible).toBe(true);
    expect(Object.is(baseEntry.weightDelta, -0)).toBe(false);
    expect(baseEntry.weightDelta).toBe(0);
    expect(baseEntry.momentDelta).toBe(0);
    expect(baseEntry.cgDelta).toBe(0);
    expect(baseEntry.statusDiff.weightLimitsChanged).toBe(false);
    expect(baseEntry.statusDiff.cgEnvelopeChanged).toBe(false);

    const fwdEntry = comparison.entries[1]!;
    expect(fwdEntry.compatible).toBe(true);
    expect(fwdEntry.snapshot.calculation?.totalWeight).toBe(2065);
    expect(fwdEntry.snapshot.calculation?.totalMoment).toBe(78315);
    expect(fwdEntry.weightDelta).toBe(-65);
    expect(fwdEntry.cgDelta).not.toBeNull();
    expect(fwdEntry.cgDelta!).toBeLessThan(0);

    const aftEntry = comparison.entries[2]!;
    expect(aftEntry.compatible).toBe(true);
    expect(aftEntry.snapshot.calculation?.totalWeight).toBe(2300);
    expect(aftEntry.snapshot.calculation?.totalMoment).toBe(111120);
    expect(aftEntry.snapshot.evaluation?.weightLimitsState).toBe("within_limits");
    expect(aftEntry.snapshot.evaluation?.cgEnvelopeState).toBe("outside_envelope");
    expect(aftEntry.weightDelta).toBe(170);
    expect(aftEntry.momentDelta).toBe(24780);
    expect(aftEntry.cgDelta).toBeCloseTo(111120 / 2300 - 86340 / 2130, 8);
    expect(aftEntry.statusDiff.weightLimitsChanged).toBe(false);
    expect(aftEntry.statusDiff.cgEnvelopeChanged).toBe(true);

    const aftBagDelta = aftEntry.stationDeltas.find(
      (s) => s.stationId === "aft-baggage"
    );
    const noseDelta = aftEntry.stationDeltas.find((s) => s.stationId === "nose-bay");
    expect(aftBagDelta?.weightDelta).toBe(90);
    expect(noseDelta?.weightDelta).toBe(-20);
  });

  it("blocks numeric comparison across mismatched aircraft profiles or unavailable profiles", () => {
    const demoProfile = createDemoAircraftProfile();
    const otherProfile: AircraftProfile = {
      ...createBlankUserProfileTemplate("user-test-2"),
      name: "User Trainer (No Envelope)",
      variantOrModel: "UT-1",
      datumDescription: "Nose tip datum",
      emptyWeight: 1200,
      emptyArm: 25,
    };

    // Never fabricate demo presets for non-demonstration profiles.
    expect(createDemoScenarioPresets(otherProfile)).toEqual([]);

    const [demoBalanced] = createDemoScenarioPresets(demoProfile);
    const otherScenario = createScenario({
      id: "other-scen",
      name: "User Baseline",
      aircraftProfileId: otherProfile.id,
      profileForDefaults: otherProfile,
      nowIso: "2026-12-18T00:00:00.000Z",
    });
    const orphanScenario = createScenario({
      id: "orphan-scen",
      name: "Missing Aircraft Scenario",
      aircraftProfileId: "missing-aircraft-id",
      items: [],
      nowIso: "2026-12-18T00:00:00.000Z",
    });

    const comparison = compareScenarios(
      demoBalanced!,
      [otherScenario, orphanScenario],
      [demoProfile, otherProfile]
    );

    const crossProfile = comparison.entries[0]!;
    expect(crossProfile.compatible).toBe(false);
    expect(crossProfile.incompatibilityReason).toMatch(
      /different aircraft profiles or datums/i
    );
    expect(crossProfile.weightDelta).toBeNull();
    expect(crossProfile.momentDelta).toBeNull();
    expect(crossProfile.cgDelta).toBeNull();
    expect(crossProfile.stationDeltas).toEqual([]);
    // Unavailable operating limits/envelopes must still evaluate honestly as unavailable.
    expect(crossProfile.snapshot.evaluation?.weightLimitsState).toBe("unavailable");
    expect(crossProfile.snapshot.evaluation?.cgEnvelopeState).toBe("unavailable");

    const orphan = comparison.entries[1]!;
    expect(orphan.snapshot.profileFound).toBe(false);
    expect(orphan.compatible).toBe(false);
    expect(orphan.weightDelta).toBeNull();
  });

  it("handles scenario baseline overrides and NaN/invalid item weights safely without leaks", () => {
    const profile = createDemoAircraftProfile();
    const base = createScenario({
      id: "base-zero",
      name: "Profile Baseline",
      aircraftProfileId: profile.id,
      profileForDefaults: profile,
      nowIso: "2026-12-18T00:00:00.000Z",
    });
    const overridden = createScenario({
      id: "weighed-override",
      name: "Annual Weighing Revision",
      aircraftProfileId: profile.id,
      profileForDefaults: profile,
      baselineOverride: {
        emptyWeight: 1540,
        emptyInputMode: "moment",
        emptyMoment: 63140,
      },
      nowIso: "2026-12-18T00:00:00.000Z",
    });
    const invalidScenario = updateScenarioItem(base, base.items[0]!.id, {
      weight: Number.NaN,
    });

    const comparison = compareScenarios(base, [overridden, invalidScenario], [profile]);
    expect(comparison.entries[0]!.weightDelta).toBe(40);
    expect(comparison.entries[0]!.momentDelta).toBe(3140);
    expect(comparison.entries[0]!.cgDelta).toBeCloseTo(63140 / 1540 - 40, 8);

    const invalidSnap = evaluateScenarioSnapshot(invalidScenario, profile);
    expect(invalidSnap.calculation?.status).toBe("invalid_input");
    expect(comparison.entries[1]!.weightDelta).toBeNull();
    expect(comparison.entries[1]!.cgDelta).toBeNull();
  });

  it("validates scenarios with LoadingScenarioSchema", () => {
    const profile = createDemoAircraftProfile();
    const [balanced] = createDemoScenarioPresets(profile);
    expect(LoadingScenarioSchema.safeParse(balanced).success).toBe(true);

    const bad = {
      ...balanced,
      baselineOverride: {
        emptyWeight: 1500,
        emptyInputMode: "arm" as const,
      },
    };
    expect(LoadingScenarioSchema.safeParse(bad).success).toBe(false);
  });
});
