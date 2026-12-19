import { describe, expect, it } from "vitest";
import {
  IMPERIAL_UNITS,
  createDemoAircraftProfile,
  type AircraftProfile,
  type CgEnvelopeDefinition,
} from "@/domain/aircraft";
import { calculateWeightAndBalance } from "@/domain/calculations";
import {
  evaluatePointAgainstEnvelope,
  evaluateWeightAndBalance,
  findEnvelopeCgIntervalsAtWeight,
  isPointInsidePolygon,
  validateEnvelopePolygon,
} from "@/domain/envelope";
import type { LoadingItem } from "@/domain/loading";

describe("CG envelope geometry and boundary rules", () => {
  it("evaluates tapered demo polygon accurately without collapsing to a rectangle", () => {
    const demo = createDemoAircraftProfile();
    const envelope = demo.cgEnvelopes[0];
    expect(envelope).toBeDefined();
    if (!envelope) return;

    // 1. Inside lower section
    const insideLower = evaluatePointAgainstEnvelope(
      envelope,
      { cg: 36, weight: 1800 },
      IMPERIAL_UNITS
    );
    expect(insideLower.status).toBe("inside");
    expect(insideLower.onBoundary).toBe(false);
    expect(insideLower.boundsAtCurrentWeight?.forwardCg).toBe(35);
    expect(insideLower.boundsAtCurrentWeight?.aftCg).toBe(48);

    // 2. Inside upper tapered section: at 2300 lb, forward edge (35,2000)->(39,2500) is at CG 37.4
    const insideTaper = evaluatePointAgainstEnvelope(
      envelope,
      { cg: 42.5, weight: 2300 },
      IMPERIAL_UNITS
    );
    expect(insideTaper.status).toBe("inside");
    expect(insideTaper.boundsAtCurrentWeight?.forwardCg).toBeCloseTo(37.4, 10);
    expect(insideTaper.boundsAtCurrentWeight?.aftCg).toBe(48);

    // 3. Same CG 36 that passed at 1800 lb MUST fail forward limit at 2300 lb due to taper
    const outsideTaperForward = evaluatePointAgainstEnvelope(
      envelope,
      { cg: 36, weight: 2300 },
      IMPERIAL_UNITS
    );
    expect(outsideTaperForward.status).toBe("outside");
    expect(outsideTaperForward.reasons.join(" ")).toMatch(
      /forward of the forward limit/i
    );
    expect(outsideTaperForward.reasons.join(" ")).toMatch(/37\.40 in/);

    // 4. Outside aft
    const outsideAft = evaluatePointAgainstEnvelope(
      envelope,
      { cg: 49.25, weight: 2100 },
      IMPERIAL_UNITS
    );
    expect(outsideAft.status).toBe("outside");
    expect(outsideAft.reasons.join(" ")).toMatch(/aft of the aft limit/i);
    expect(outsideAft.reasons.join(" ")).toMatch(/1\.25 in/);

    // 5. Above max polygon weight (no extrapolation)
    const aboveMax = evaluatePointAgainstEnvelope(
      envelope,
      { cg: 42, weight: 2600 },
      IMPERIAL_UNITS
    );
    expect(aboveMax.status).toBe("outside");
    expect(aboveMax.reasons.join(" ")).toMatch(/upper weight boundary/i);

    // 6. Below min polygon weight (no extrapolation)
    const belowMin = evaluatePointAgainstEnvelope(
      envelope,
      { cg: 40, weight: 1400 },
      IMPERIAL_UNITS
    );
    expect(belowMin.status).toBe("outside");
    expect(belowMin.reasons.join(" ")).toMatch(/below the minimum/i);
  });

  it("handles exact vertices, edges, and tiny floating-point boundary drift consistently", () => {
    const demo = createDemoAircraftProfile();
    const envelope = demo.cgEnvelopes[0];
    if (!envelope) return;

    // Exact vertex (39, 2500)
    const vertexCheck = evaluatePointAgainstEnvelope(
      envelope,
      { cg: 39, weight: 2500 },
      IMPERIAL_UNITS
    );
    expect(vertexCheck.status).toBe("inside");
    expect(vertexCheck.onBoundary).toBe(true);

    // Exact midpoint on sloped forward edge (35,2000)->(39,2500) => (37, 2250)
    const edgeMid = evaluatePointAgainstEnvelope(
      envelope,
      { cg: 37, weight: 2250 },
      IMPERIAL_UNITS
    );
    expect(edgeMid.status).toBe("inside");
    expect(edgeMid.onBoundary).toBe(true);

    // Tiny IEEE-754 drift (1e-12) on boundary stays onBoundary within EPSILON
    const driftedEdge = isPointInsidePolygon(
      { cg: 37 + 1e-12, weight: 2250 },
      envelope.vertices
    );
    expect(driftedEdge.inside).toBe(true);
    expect(driftedEdge.onBoundary).toBe(true);

    // Meaningful outside point (0.01 in forward of sloped edge) is outside
    const clearlyOutside = isPointInsidePolygon(
      { cg: 36.99, weight: 2250 },
      envelope.vertices
    );
    expect(clearlyOutside.inside).toBe(false);
  });

  it("evaluates concave polygons and pointed vertices accurately", () => {
    // Concave L-shaped envelope: cutout in upper-aft corner (CG > 42 above 2000 lb)
    const concave: CgEnvelopeDefinition = {
      id: "concave-env",
      name: "Concave Test Envelope",
      vertices: [
        { cg: 35, weight: 1500 },
        { cg: 35, weight: 2500 },
        { cg: 42, weight: 2500 },
        { cg: 42, weight: 2000 },
        { cg: 48, weight: 2000 },
        { cg: 48, weight: 1500 },
      ],
    };

    expect(
      evaluatePointAgainstEnvelope(concave, { cg: 45, weight: 1800 }, IMPERIAL_UNITS)
        .status
    ).toBe("inside");
    expect(
      evaluatePointAgainstEnvelope(concave, { cg: 38, weight: 2300 }, IMPERIAL_UNITS)
        .status
    ).toBe("inside");
    expect(
      evaluatePointAgainstEnvelope(concave, { cg: 45, weight: 2300 }, IMPERIAL_UNITS)
        .status
    ).toBe("outside");

    // Pointed triangle tip
    const triangle: CgEnvelopeDefinition = {
      id: "tri-env",
      name: "Triangle Tip",
      vertices: [
        { cg: 35, weight: 1500 },
        { cg: 40, weight: 2500 },
        { cg: 45, weight: 1500 },
      ],
    };
    const boundsAtTip = findEnvelopeCgIntervalsAtWeight(triangle.vertices, 2500);
    expect(boundsAtTip.withinWeightRange).toBe(true);
    expect(boundsAtTip.forwardCg).toBe(40);
    expect(boundsAtTip.aftCg).toBe(40);
  });

  it("rejects missing, < 3 vertex, collinear, or non-finite envelopes as unavailable", () => {
    expect(validateEnvelopePolygon([]).valid).toBe(false);
    expect(
      validateEnvelopePolygon([
        { cg: 35, weight: 1500 },
        { cg: 45, weight: 2500 },
      ]).valid
    ).toBe(false);
    expect(
      validateEnvelopePolygon([
        { cg: 35, weight: 1500 },
        { cg: 40, weight: 2000 },
        { cg: 45, weight: 2500 },
      ]).valid
    ).toBe(false);
    expect(
      validateEnvelopePolygon([
        { cg: Number.NaN, weight: 1500 },
        { cg: 40, weight: 2000 },
        { cg: 45, weight: 1500 },
      ]).valid
    ).toBe(false);
  });
});

describe("independent four-state evaluation", () => {
  it("reports inside_envelope and within_limits for valid loaded demo aircraft", () => {
    const demo = createDemoAircraftProfile();
    const items: LoadingItem[] = [
      {
        id: "front",
        label: "Pilot & Front",
        category: "seat",
        stationId: "front-seats",
        weight: 340,
        weightUnit: "lb",
        enabled: true,
      },
      {
        id: "fuel",
        label: "Wing Fuel",
        category: "fuel",
        stationId: "wing-fuel",
        weight: 240,
        weightUnit: "lb",
        enabled: true,
      },
    ];

    const calc = calculateWeightAndBalance(demo, items);
    const evaluation = evaluateWeightAndBalance(demo, calc);

    expect(evaluation.calculationState).toBe("completed");
    expect(evaluation.weightLimitsState).toBe("within_limits");
    expect(evaluation.cgEnvelopeState).toBe("inside_envelope");
    expect(evaluation.sourceDataState).toBe("demonstration_synthetic");
    expect(evaluation.zeroFuelEnvelopeStatus).toBe("inside");
  });

  it("keeps weight limit checks independent from CG envelope checks", () => {
    const demo = createDemoAircraftProfile();
    // Load 800 lb of non-fuel payload at front/rear seats:
    // Total weight = 1500 + 800 = 2300 lb <= 2500 lb MTOW and inside CG envelope,
    // BUT Zero-Fuel Weight = 2300 lb > Max Zero-Fuel Weight (2250 lb)!
    const items: LoadingItem[] = [
      {
        id: "front",
        label: "Front Heavy",
        category: "seat",
        stationId: "front-seats", // max 420
        weight: 410,
        weightUnit: "lb",
        enabled: true,
      },
      {
        id: "rear",
        label: "Rear Heavy",
        category: "seat",
        stationId: "rear-seats", // max 400
        weight: 390,
        weightUnit: "lb",
        enabled: true,
      },
    ];

    const calc = calculateWeightAndBalance(demo, items);
    const evaluation = evaluateWeightAndBalance(demo, calc);

    expect(evaluation.calculationState).toBe("completed");
    expect(evaluation.cgEnvelopeState).toBe("inside_envelope");
    expect(evaluation.weightLimitsState).toBe("exceeds_limits");
    expect(
      evaluation.weightChecks.find((c) => c.id === "maxZeroFuelWeight")?.status
    ).toBe("exceeded");

    // Also test station exceedance while CG stays inside envelope
    const stationOverloadItems: LoadingItem[] = [
      {
        id: "front",
        label: "Pilot",
        category: "seat",
        stationId: "front-seats",
        weight: 200,
        weightUnit: "lb",
        enabled: true,
      },
      {
        id: "bag",
        label: "Overloaded Baggage",
        category: "baggage",
        stationId: "aft-baggage", // max 120, arm 96
        weight: 140,
        weightUnit: "lb",
        enabled: true,
      },
    ];
    const stationCalc = calculateWeightAndBalance(demo, stationOverloadItems);
    const stationEval = evaluateWeightAndBalance(demo, stationCalc);

    expect(stationEval.cgEnvelopeState).toBe("inside_envelope");
    expect(stationEval.weightLimitsState).toBe("exceeds_limits");
    expect(stationEval.stationExceedances).toHaveLength(1);
  });

  it("never produces a false positive when limits, envelope, or source metadata are missing", () => {
    const demo = createDemoAircraftProfile();

    // Missing limits & missing envelope
    const noLimitsProfile: AircraftProfile = {
      ...demo,
      weightLimits: {},
      stations: demo.stations.map((s) => ({ ...s, maxWeight: undefined })),
      cgEnvelopes: [],
    };
    const calc = calculateWeightAndBalance(noLimitsProfile, []);
    const evalMissing = evaluateWeightAndBalance(noLimitsProfile, calc);

    expect(evalMissing.calculationState).toBe("completed");
    expect(evalMissing.weightLimitsState).toBe("unavailable");
    expect(evalMissing.cgEnvelopeState).toBe("unavailable");

    // User profile marked incomplete_source_data MUST NOT evaluate limits/envelopes as passing
    const unverifiedUserProfile: AircraftProfile = {
      ...demo,
      id: "unverified-user",
      dataClassification: "user_documented",
      validationStatus: "incomplete_source_data",
      demoNotice: undefined,
      sourceReference: undefined,
    };
    const evalUnverified = evaluateWeightAndBalance(
      unverifiedUserProfile,
      calculateWeightAndBalance(unverifiedUserProfile, [])
    );
    expect(evalUnverified.sourceDataState).toBe("incomplete_source_data");
    expect(evalUnverified.weightLimitsState).toBe("unavailable");
    expect(evalUnverified.cgEnvelopeState).toBe("unavailable");
  });

  it("supports multiple envelopes and flags zero-fuel CG excursion independently", () => {
    const demo = createDemoAircraftProfile();
    const utilityEnv: CgEnvelopeDefinition = {
      id: "utility-demo",
      name: "Utility Envelope (Fictional Demo)",
      vertices: [
        { cg: 35, weight: 1500 },
        { cg: 35, weight: 2100 },
        { cg: 40, weight: 2100 },
        { cg: 40, weight: 1500 },
      ],
    };
    const multiProfile: AircraftProfile = {
      ...demo,
      cgEnvelopes: [...demo.cgEnvelopes, utilityEnv],
    };

    // Load puts total weight at 2050 (within utility weight, CG ~42.5 -> outside utility, inside normal!)
    const items: LoadingItem[] = [
      {
        id: "front",
        label: "Pilot",
        category: "seat",
        stationId: "front-seats",
        weight: 170,
        weightUnit: "lb",
        enabled: true,
      },
      {
        id: "rear",
        label: "Rear",
        category: "seat",
        stationId: "rear-seats",
        weight: 160,
        weightUnit: "lb",
        enabled: true,
      },
      {
        id: "fuel",
        label: "Fuel",
        category: "fuel",
        stationId: "wing-fuel",
        weight: 220,
        weightUnit: "lb",
        enabled: true,
      },
    ];
    const calc = calculateWeightAndBalance(multiProfile, items);

    const normalSelected = evaluateWeightAndBalance(multiProfile, calc, {
      selectedEnvelopeId: "normal-demo",
    });
    expect(normalSelected.cgEnvelopeState).toBe("inside_envelope");

    const utilitySelected = evaluateWeightAndBalance(multiProfile, calc, {
      selectedEnvelopeId: "utility-demo",
    });
    expect(utilitySelected.cgEnvelopeState).toBe("outside_envelope");
  });

  it("marks weight and envelope checks as not_evaluated when calculation fails", () => {
    const demo = createDemoAircraftProfile();
    const invalidCalc = calculateWeightAndBalance(demo, [
      {
        id: "bad",
        label: "Bad Weight",
        category: "cargo",
        stationId: "nose-bay",
        weight: Number.NaN,
        weightUnit: "lb",
        enabled: true,
      },
    ]);

    const evaluation = evaluateWeightAndBalance(demo, invalidCalc);
    expect(evaluation.calculationState).toBe("invalid_input");
    expect(evaluation.weightLimitsState).toBe("not_evaluated");
    expect(evaluation.cgEnvelopeState).toBe("not_evaluated");
    expect(evaluation.zeroFuelEnvelopeStatus).toBe("not_evaluated");
  });
});
