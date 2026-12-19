import { describe, expect, it } from "vitest";
import { createDemoAircraftProfile } from "@/domain/aircraft";
import { calculateWeightAndBalance } from "@/domain/calculations";
import { evaluateWeightAndBalance } from "@/domain/envelope";
import { FUSELAGE_CENTER_Y, buildSimulatorProjection } from "../layout-geometry";

describe("buildSimulatorProjection", () => {
  it("projects negative, datum, and positive arms proportionally along longitudinal axis", () => {
    const profile = createDemoAircraftProfile();
    const calc = calculateWeightAndBalance(profile, []);
    expect(calc.status).toBe("valid");
    if (calc.status !== "valid") return;

    const evaluation = evaluateWeightAndBalance(profile, calc);

    const projection = buildSimulatorProjection({
      profile,
      stationTotals: calc.stationTotals,
      emptyArm: calc.emptyArm,
      currentCg: calc.cg,
      evaluation,
    });

    const noseBox = projection.stationBoxes.find(
      (box) => box.station.id === "nose-bay"
    );
    const frontBox = projection.stationBoxes.find(
      (box) => box.station.id === "front-seats"
    );
    const rearBox = projection.stationBoxes.find(
      (box) => box.station.id === "rear-seats"
    );
    const aftBox = projection.stationBoxes.find(
      (box) => box.station.id === "aft-baggage"
    );
    const wingBox = projection.stationBoxes.find(
      (box) => box.station.id === "wing-fuel"
    );

    expect(noseBox).toBeDefined();
    expect(frontBox).toBeDefined();
    expect(rearBox).toBeDefined();
    expect(aftBox).toBeDefined();
    expect(wingBox).toBeDefined();

    if (!noseBox || !frontBox || !rearBox || !aftBox || !wingBox) return;

    // Negative arm (-15 in) projects strictly left of datum (0 in); positive arms strictly right.
    expect(noseBox.x + noseBox.width / 2).toBeLessThan(projection.datumX);
    expect(frontBox.x + frontBox.width / 2).toBeGreaterThan(projection.datumX);
    expect(frontBox.x).toBeLessThan(rearBox.x);
    expect(rearBox.x).toBeLessThan(aftBox.x);

    // Wing fuel separates vertically from fuselage centerline.
    expect(wingBox.isWingTank).toBe(true);
    expect(wingBox.y + wingBox.height).toBeLessThan(FUSELAGE_CENTER_Y);

    // Allowable CG band maps forwardCg..aftCg within finite X interval.
    expect(projection.cgBand).not.toBeNull();
    if (projection.cgBand) {
      expect(projection.cgBand.forwardCg).toBeLessThan(projection.cgBand.aftCg);
      expect(projection.cgBand.forwardX).toBeLessThan(projection.cgBand.aftX);
    }
  });

  it("nudges colocated fuselage stations vertically so boxes do not overlap", () => {
    const base = createDemoAircraftProfile();
    const colocatedProfile = {
      ...base,
      stations: [
        {
          id: "upper-bay",
          name: "Upper Cabin",
          category: "seat" as const,
          arm: 50,
          layoutSlot: "cabin-front" as const,
        },
        {
          id: "lower-bay",
          name: "Lower Cargo",
          category: "cargo" as const,
          arm: 50,
          layoutSlot: "cargo-pod" as const,
        },
      ],
    };

    const projection = buildSimulatorProjection({
      profile: colocatedProfile,
      stationTotals: [],
      emptyArm: 40,
      currentCg: 40,
      evaluation: null,
    });

    const first = projection.stationBoxes[0];
    const second = projection.stationBoxes[1];
    expect(first).toBeDefined();
    expect(second).toBeDefined();
    if (!first || !second) return;

    const verticalGap = Math.abs(first.y - second.y);
    expect(verticalGap).toBeGreaterThanOrEqual(first.height);
  });

  it("handles null baseline/CG inputs safely without NaN or Infinity coordinates", () => {
    const profile = createDemoAircraftProfile();
    const projection = buildSimulatorProjection({
      profile,
      stationTotals: [],
      emptyArm: null,
      currentCg: null,
      evaluation: null,
    });

    expect(Number.isFinite(projection.datumX)).toBe(true);
    expect(projection.emptyCgX).toBeNull();
    expect(projection.currentCgX).toBeNull();
    expect(projection.cgBand).toBeNull();
  });
});
