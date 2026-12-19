import { describe, expect, it } from "vitest";
import {
  IMPERIAL_UNITS,
  METRIC_UNITS,
  createDemoAircraftProfile,
  type AircraftProfile,
} from "@/domain/aircraft";
import {
  INCHES_TO_MILLIMETERS,
  POUNDS_TO_KILOGRAMS,
  POUND_INCHES_TO_KILOGRAM_MILLIMETERS,
  calculateFromBaselineAndStations,
  calculateItemMoment,
  calculateLoadingDelta,
  calculateWeightAndBalance,
  convertArm,
  convertInputWeightToNative,
  convertMoment,
  convertWeight,
  formatArm,
  formatCg,
  formatCgInPreference,
  formatMoment,
  formatMomentInPreference,
  formatSignedDelta,
  formatWeight,
  formatWeightInPreference,
  neumaierSum,
} from "@/domain/calculations";
import {
  addLoadingItem,
  removeLoadingItem,
  updateLoadingItem,
  type LoadingItem,
} from "@/domain/loading";

function buildStandardDemoLoading(): LoadingItem[] {
  return [
    {
      id: "load-nose",
      label: "Nose Calibration Ballast",
      category: "cargo",
      stationId: "nose-bay", // arm -15
      weight: 40,
      weightUnit: "lb",
      armUnit: "in",
      enabled: true,
    },
    {
      id: "load-front",
      label: "Front Occupants",
      category: "seat",
      stationId: "front-seats", // arm 36
      weight: 340,
      weightUnit: "lb",
      armUnit: "in",
      enabled: true,
    },
    {
      id: "load-rear",
      label: "Rear Passenger",
      category: "seat",
      stationId: "rear-seats", // arm 72
      weight: 160,
      weightUnit: "lb",
      armUnit: "in",
      enabled: true,
    },
    {
      id: "load-fuel",
      label: "Wing Fuel",
      category: "fuel",
      stationId: "wing-fuel", // arm 48
      weight: 240,
      weightUnit: "lb",
      armUnit: "in",
      enabled: true,
    },
    {
      id: "load-bag",
      label: "Aft Suitcase",
      category: "baggage",
      stationId: "aft-baggage", // arm 96
      weight: 60,
      weightUnit: "lb",
      armUnit: "in",
      enabled: true,
    },
  ];
}

describe("calculation engine core math", () => {
  it("computes hand-verified moments, totals, zero-fuel values, and unrounded CG for multi-station loading", () => {
    const demo = createDemoAircraftProfile();
    const items = buildStandardDemoLoading();

    const result = calculateWeightAndBalance(demo, items);

    expect(result.status).toBe("valid");
    expect(result.issues).toHaveLength(0);
    expect(result.emptyWeight).toBe(1500);
    expect(result.emptyArm).toBe(40);
    expect(result.emptyMoment).toBe(60000);

    // Individual moments: -600, 12240, 11520, 11520, 5760
    expect(result.items.map((item) => item.moment)).toEqual([
      -600, 12240, 11520, 11520, 5760,
    ]);

    expect(result.additionalWeight).toBe(840);
    expect(result.additionalMoment).toBe(40440);
    expect(result.totalWeight).toBe(2340);
    expect(result.totalMoment).toBe(100440);
    // Preserves full internal floating-point precision: 100440 / 2340 = 42.92307692307692...
    expect(result.cg).toBeCloseTo(100440 / 2340, 12);

    expect(result.fuelWeight).toBe(240);
    expect(result.zeroFuelWeight).toBe(2100);
    expect(result.zeroFuelMoment).toBe(88920);
    expect(result.zeroFuelCg).toBeCloseTo(88920 / 2100, 12);
  });

  it("supports authoritative empty moment input mode without rounding error", () => {
    const demo = createDemoAircraftProfile();
    const momentModeProfile: AircraftProfile = {
      ...demo,
      emptyInputMode: "moment",
      emptyArm: undefined,
      emptyMoment: 60100,
    };

    const result = calculateWeightAndBalance(momentModeProfile, []);

    expect(result.status).toBe("valid");
    expect(result.emptyMoment).toBe(60100);
    expect(result.emptyArm).toBeCloseTo(60100 / 1500, 12);
    expect(result.totalWeight).toBe(1500);
    expect(result.totalMoment).toBe(60100);
    expect(result.cg).toBeCloseTo(60100 / 1500, 12);
  });

  it("handles empty loading configurations cleanly", () => {
    const demo = createDemoAircraftProfile();
    const result = calculateWeightAndBalance(demo, []);

    expect(result.status).toBe("valid");
    expect(result.items).toHaveLength(0);
    expect(result.additionalWeight).toBe(0);
    expect(result.additionalMoment).toBe(0);
    expect(result.totalWeight).toBe(1500);
    expect(result.totalMoment).toBe(60000);
    expect(result.cg).toBe(40);
  });

  it("excludes disabled items from totals and aggregates multi-item station limits", () => {
    const demo = createDemoAircraftProfile();
    const items: LoadingItem[] = [
      {
        id: "bag-1",
        label: "Suitcase A",
        category: "baggage",
        stationId: "aft-baggage", // maxWeight 120, arm 96
        weight: 70,
        weightUnit: "lb",
        enabled: true,
      },
      {
        id: "bag-2",
        label: "Tool Kit",
        category: "baggage",
        stationId: "aft-baggage",
        weight: 60,
        weightUnit: "lb",
        enabled: true,
      },
      {
        id: "disabled-item",
        label: "Optional Gear",
        category: "cargo",
        stationId: "nose-bay",
        weight: 50,
        weightUnit: "lb",
        enabled: false,
      },
    ];

    const result = calculateWeightAndBalance(demo, items);
    expect(result.status).toBe("valid");
    expect(result.additionalWeight).toBe(130);
    expect(result.items[2]?.effectiveWeight).toBe(0);
    expect(result.items[2]?.moment).toBe(0);

    const aftStation = result.stationTotals.find((s) => s.stationId === "aft-baggage");
    expect(aftStation?.totalWeight).toBe(130);
    expect(aftStation?.exceedsMaxWeight).toBe(true);
    expect(result.items[0]?.exceedsItemStationLimit).toBe(false);
    expect(result.items[1]?.exceedsItemStationLimit).toBe(false);
  });
});

describe("calculation edge cases and numerical safety", () => {
  it("guards zero total weight safely without returning NaN or Infinity", () => {
    const result = calculateFromBaselineAndStations(
      {
        emptyWeight: 0,
        emptyInputMode: "arm",
        emptyArm: 0,
        units: IMPERIAL_UNITS,
      },
      [],
      []
    );

    expect(result.status).toBe("invalid_total_weight");
    expect(result.totalWeight).toBe(0);
    expect(result.cg).toBeNull();
    expect(result.zeroFuelCg).toBeNull();
    expect(result.issues[0]?.code).toBe("invalid_total_weight");
  });

  it("handles negative, zero, and symmetrically canceling arms cleanly", () => {
    const result = calculateFromBaselineAndStations(
      {
        emptyWeight: 100,
        emptyInputMode: "arm",
        emptyArm: 0,
        units: IMPERIAL_UNITS,
      },
      [],
      [
        {
          id: "fwd",
          label: "Forward",
          category: "cargo",
          stationId: null,
          customArm: -20,
          weight: 100,
          weightUnit: "lb",
          enabled: true,
        },
        {
          id: "aft",
          label: "Aft",
          category: "cargo",
          stationId: null,
          customArm: 20,
          weight: 100,
          weightUnit: "lb",
          enabled: true,
        },
        {
          id: "zero-wt-neg-arm",
          label: "Empty Forward Slot",
          category: "cargo",
          stationId: null,
          customArm: -15,
          weight: 0,
          weightUnit: "lb",
          enabled: true,
        },
      ]
    );

    expect(result.status).toBe("valid");
    expect(result.totalWeight).toBe(300);
    expect(result.totalMoment).toBe(0);
    expect(result.cg).toBe(0);
    // Ensures -0 is normalized to +0
    expect(Object.is(result.cg, 0)).toBe(true);
    expect(Object.is(result.items[2]?.moment, 0)).toBe(true);
  });

  it("preserves exact fractional weights and arms without premature rounding", () => {
    const demo = createDemoAircraftProfile();
    const result = calculateFromBaselineAndStations(
      {
        emptyWeight: 1500.25,
        emptyInputMode: "arm",
        emptyArm: 40.125,
        units: IMPERIAL_UNITS,
      },
      demo.stations,
      [
        {
          id: "frac-1",
          label: "Fractional Load",
          category: "cargo",
          stationId: null,
          customArm: 12.345,
          weight: 123.45,
          weightUnit: "lb",
          enabled: true,
        },
      ]
    );

    expect(result.status).toBe("valid");
    const expectedEmptyMoment = 1500.25 * 40.125;
    const expectedItemMoment = 123.45 * 12.345;
    const expectedTotalWeight = 1500.25 + 123.45;
    const expectedTotalMoment = expectedEmptyMoment + expectedItemMoment;

    expect(result.emptyMoment).toBe(expectedEmptyMoment);
    expect(result.items[0]?.moment).toBe(expectedItemMoment);
    expect(result.totalWeight).toBeCloseTo(expectedTotalWeight, 12);
    expect(result.totalMoment).toBeCloseTo(expectedTotalMoment, 12);
    expect(result.cg).toBeCloseTo(expectedTotalMoment / expectedTotalWeight, 12);
  });

  it("supports large transport-scale weights and moments accurately", () => {
    const result = calculateFromBaselineAndStations(
      {
        emptyWeight: 125000,
        emptyInputMode: "arm",
        emptyArm: 850,
        units: IMPERIAL_UNITS,
      },
      [],
      [
        {
          id: "cargo-main",
          label: "Main Deck Cargo",
          category: "cargo",
          stationId: null,
          customArm: 920,
          weight: 45000,
          weightUnit: "lb",
          enabled: true,
        },
        {
          id: "fuel-center",
          label: "Center Tank Fuel",
          category: "fuel",
          stationId: null,
          customArm: 810,
          weight: 60000,
          weightUnit: "lb",
          enabled: true,
        },
      ]
    );

    // 125000*850 + 45000*920 + 60000*810 = 106,250,000 + 41,400,000 + 48,600,000 = 196,250,000
    expect(result.status).toBe("valid");
    expect(result.totalWeight).toBe(230000);
    expect(result.totalMoment).toBe(196250000);
    expect(result.cg).toBeCloseTo(196250000 / 230000, 12);
    expect(result.zeroFuelWeight).toBe(170000);
  });

  it("handles floating-point precision and Neumaier compensated summation", () => {
    // Naive sequential addition (1e12 + 0.125 - 1e12 + 0.375) loses 0.125 in IEEE-754
    expect(neumaierSum([1e12, 0.125, -1e12, 0.375])).toBe(0.5);
    expect(neumaierSum([0.1, 0.2])).toBeCloseTo(0.3, 15);
  });

  it("rejects NaN, Infinity, negative weights, unknown stations, and mixed units safely", () => {
    const demo = createDemoAircraftProfile();

    expect(calculateItemMoment(Number.NaN, 40)).toBeNull();
    expect(calculateItemMoment(100, Number.POSITIVE_INFINITY)).toBeNull();
    expect(calculateItemMoment(-10, 40)).toBeNull();

    const invalidWeightResult = calculateWeightAndBalance(demo, [
      {
        id: "bad-wt",
        label: "Invalid Load",
        category: "cargo",
        stationId: "front-seats",
        weight: Number.NaN,
        weightUnit: "lb",
        enabled: true,
      },
    ]);
    expect(invalidWeightResult.status).toBe("invalid_input");
    expect(invalidWeightResult.cg).toBeNull();

    const negativeEmpty = calculateFromBaselineAndStations(
      {
        emptyWeight: -100,
        emptyInputMode: "arm",
        emptyArm: 40,
        units: IMPERIAL_UNITS,
      },
      [],
      []
    );
    expect(negativeEmpty.status).toBe("invalid_input");
    expect(negativeEmpty.cg).toBeNull();

    const unknownStation = calculateWeightAndBalance(demo, [
      {
        id: "bad-station",
        label: "Mystery Item",
        category: "cargo",
        stationId: "non-existent",
        weight: 50,
        weightUnit: "lb",
        enabled: true,
      },
    ]);
    expect(unknownStation.status).toBe("invalid_input");
    expect(unknownStation.issues[0]?.code).toBe("unknown_station");

    const unitMismatchWeight = calculateWeightAndBalance(demo, [
      {
        id: "kg-item",
        label: "Metric Cargo",
        category: "cargo",
        stationId: "aft-baggage",
        weight: 20,
        weightUnit: "kg",
        enabled: true,
      },
    ]);
    expect(unitMismatchWeight.status).toBe("unit_mismatch");
    expect(unitMismatchWeight.cg).toBeNull();

    const unitMismatchArm = calculateWeightAndBalance(demo, [
      {
        id: "mm-item",
        label: "Metric Arm",
        category: "cargo",
        stationId: null,
        customArm: 1000,
        weight: 20,
        weightUnit: "lb",
        armUnit: "mm",
        enabled: true,
      },
    ]);
    expect(unitMismatchArm.status).toBe("unit_mismatch");
    expect(unitMismatchArm.cg).toBeNull();
  });

  it("computes delta effects when adding, updating, or removing loading items", () => {
    const demo = createDemoAircraftProfile();
    const baseItems = buildStandardDemoLoading();

    const withExtraAft = addLoadingItem(baseItems, {
      id: "extra-aft",
      label: "Extra Aft Gear",
      category: "baggage",
      stationId: "aft-baggage", // arm 96 > current CG (~42.92)
      weight: 40,
      weightUnit: "lb",
      enabled: true,
    });
    const addDelta = calculateLoadingDelta(demo, baseItems, withExtraAft);
    expect(addDelta.weightDelta).toBe(40);
    expect(addDelta.momentDelta).toBe(40 * 96);
    expect(addDelta.cgDelta).not.toBeNull();
    expect(addDelta.cgDelta ?? 0).toBeGreaterThan(0);

    const heavierNose = updateLoadingItem(baseItems, "load-nose", { weight: 80 });
    const noseDelta = calculateLoadingDelta(demo, baseItems, heavierNose);
    expect(noseDelta.weightDelta).toBe(40);
    expect(noseDelta.momentDelta).toBe(40 * -15);
    expect(noseDelta.cgDelta ?? 0).toBeLessThan(0);

    const removedAft = removeLoadingItem(withExtraAft, "extra-aft");
    const roundTrip = calculateLoadingDelta(demo, baseItems, removedAft);
    expect(roundTrip.weightDelta).toBe(0);
    expect(roundTrip.momentDelta).toBe(0);
    expect(roundTrip.cgDelta).toBe(0);
  });
});

describe("unit conversions and display formatters", () => {
  it("converts units using exact international factors and guards non-finite inputs", () => {
    expect(convertWeight(100, "lb", "kg")).toBeCloseTo(100 * POUNDS_TO_KILOGRAMS, 10);
    expect(convertWeight(100, "lb", "lb")).toBe(100);
    expect(convertWeight(Number.NaN, "lb", "kg")).toBeNull();

    expect(convertArm(10, "in", "mm")).toBe(10 * INCHES_TO_MILLIMETERS);
    expect(convertArm(254, "mm", "in")).toBeCloseTo(10, 12);
    expect(convertArm(Number.POSITIVE_INFINITY, "in", "mm")).toBeNull();
  });

  it("formats numbers safely with rounding only at presentation time and never shows -0 or NaN", () => {
    expect(formatWeight(2340, "lb")).toBe("2,340.0 lb");
    expect(formatArm(42.9230769, "in")).toBe("42.92 in");
    expect(formatMoment(100440, "lb-in")).toBe("100,440 lb-in");
    expect(formatCg(42.926, "in", 2)).toBe("42.93 in");

    // Negative zero / near-zero normalization
    expect(formatCg(-0, "in", 2)).toBe("0.00 in");
    expect(formatCg(-0.001, "in", 2)).toBe("0.00 in");
    expect(formatSignedDelta(-0.001, "in", 2)).toBe("0.00 in");
    expect(formatSignedDelta(1.256, "in", 2)).toBe("+1.26 in");
    expect(formatSignedDelta(-1.256, "in", 2)).toBe("-1.26 in");

    // Safe fallbacks for null/undefined/NaN/Infinity
    expect(formatWeight(null, "lb")).toBe("—");
    expect(formatCg(Number.NaN, "in")).toBe("—");
    expect(formatMoment(Number.POSITIVE_INFINITY, "lb-in")).toBe("—");
  });

  it("computes full weight, moment, and CG cleanly for native metric (kg/mm) profiles and converts display units safely", () => {
    const metricProfile: AircraftProfile = {
      id: "metric-demo-calc",
      name: "Metric Study Profile",
      variantOrModel: "M-100",
      category: "single_engine",
      dataClassification: "demonstration",
      validationStatus: "demo_synthetic",
      dataRevision: "Demo Rev 1",
      units: METRIC_UNITS,
      datumDescription: "Nose datum (0 mm)",
      emptyWeight: 700,
      emptyInputMode: "arm",
      emptyArm: 1000,
      weightLimits: { maxTakeoffWeight: 1100 },
      stations: [
        { id: "crew", name: "Crew", category: "seat", arm: 950 },
        { id: "fuel", name: "Fuel", category: "fuel", arm: 1150 },
      ],
      cgEnvelopes: [],
    };

    const result = calculateWeightAndBalance(metricProfile, [
      {
        id: "crew-load",
        label: "Crew",
        category: "seat",
        stationId: "crew",
        weight: 160,
        weightUnit: "kg",
        armUnit: "mm",
        enabled: true,
      },
      {
        id: "fuel-load",
        label: "Fuel",
        category: "fuel",
        stationId: "fuel",
        weight: 100,
        weightUnit: "kg",
        armUnit: "mm",
        enabled: true,
      },
    ]);

    expect(result.status).toBe("valid");
    expect(result.totalWeight).toBe(960);
    expect(result.totalMoment).toBe(700 * 1000 + 160 * 950 + 100 * 1150);
    expect(result.cg).toBeCloseTo(967000 / 960, 12);

    // Moment & display unit conversion helpers preserve full precision until formatting
    expect(convertMoment(100, "lb-in", "kg-mm")).toBeCloseTo(
      100 * POUND_INCHES_TO_KILOGRAM_MILLIMETERS,
      10
    );
    expect(convertMoment(100, "kg-mm", "kg-mm")).toBe(100);
    expect(convertMoment(Number.NaN, "lb-in", "kg-mm")).toBeNull();

    // 1,500 lb -> 680.388555 kg
    expect(formatWeightInPreference(1500, "lb", "metric_kg_mm", 1)).toBe("680.4 kg");
    expect(formatWeightInPreference(1500, "lb", "imperial_lb_in", 2)).toBe(
      "1,500.00 lb"
    );
    expect(formatCgInPreference(40, "in", "metric_kg_mm", 1)).toBe("1,016.0 mm");
    expect(formatMomentInPreference(1000, "lb-in", "metric_kg_mm", 0)).toBe(
      "11,521 kg-mm"
    );

    const nativeRoundTrip = convertInputWeightToNative(
      680.388555,
      "metric_kg_mm",
      "lb"
    );
    expect(nativeRoundTrip).toBeCloseTo(1500, 6);
  });
});
