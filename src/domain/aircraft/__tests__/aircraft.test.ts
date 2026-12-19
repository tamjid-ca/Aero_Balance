import { describe, expect, it } from "vitest";
import {
  AircraftProfileSchema,
  IMPERIAL_UNITS,
  METRIC_UNITS,
  computeEnvelopePolygonArea,
  createBlankUserProfileTemplate,
  createDemoAircraftProfile,
  type AircraftProfile,
} from "@/domain/aircraft";

function makeValidUserDocumentedProfile(): AircraftProfile {
  return {
    id: "user-sample-doc-1",
    name: "Trainer Test Airframe",
    variantOrModel: "Model T-100",
    category: "single_engine",
    dataClassification: "user_documented",
    validationStatus: "source_referenced",
    dataRevision: "Rev A (2026-01-15)",
    units: IMPERIAL_UNITS,
    datumDescription: "Reference datum at forward bulkhead (0.0 in).",
    emptyWeight: 1420,
    emptyInputMode: "arm",
    emptyArm: 38.5,
    weightLimits: {
      maxRampWeight: 2320,
      maxTakeoffWeight: 2300,
      maxLandingWeight: 2300,
      maxZeroFuelWeight: 2100,
    },
    stations: [
      {
        id: "front-row",
        name: "Pilot & Co-Pilot",
        category: "seat",
        arm: 37,
        maxWeight: 400,
      },
      {
        id: "fuel-main",
        name: "Main Fuel",
        category: "fuel",
        arm: 46,
        maxWeight: 240,
      },
    ],
    cgEnvelopes: [
      {
        id: "normal-cat",
        name: "Normal Category",
        vertices: [
          { cg: 34, weight: 1420 },
          { cg: 34, weight: 1950 },
          { cg: 38, weight: 2300 },
          { cg: 46, weight: 2300 },
          { cg: 46, weight: 1420 },
        ],
      },
    ],
    sourceReference: {
      documentTitle: "Sample Approved Flight Manual Section 6",
      issuingAuthority: "Example Airframe Works",
      revisionOrDate: "Rev 4 / 2025-11-01",
      pageOrSection: "Section 6, pp. 6-4 to 6-11",
      aircraftModelVariant: "Model T-100 S/N 1001+",
      applicabilityNotes: "User-verified equipment list required before use.",
    },
  };
}

describe("aircraft domain schemas and fictional demo profile", () => {
  it("builds a valid, clearly marked fictional demonstration profile with signed arms and polygonal envelope", () => {
    const demoA = createDemoAircraftProfile();
    const demoB = createDemoAircraftProfile();

    expect(demoA).not.toBe(demoB);
    expect(demoA.dataClassification).toBe("demonstration");
    expect(demoA.validationStatus).toBe("demo_synthetic");
    expect(demoA.demoNotice).toMatch(/FICTIONAL DEMONSTRATION DATA/i);
    expect(demoA.stations.some((s) => s.arm < 0)).toBe(true);
    expect(demoA.cgEnvelopes[0]?.vertices.length).toBeGreaterThanOrEqual(5);
    expect(
      computeEnvelopePolygonArea(demoA.cgEnvelopes[0]?.vertices ?? [])
    ).toBeGreaterThan(0);

    const parsed = AircraftProfileSchema.safeParse(demoA);
    expect(parsed.success).toBe(true);
  });

  it("validates a complete user_documented profile with empty arm mode and source reference", () => {
    const profile = makeValidUserDocumentedProfile();
    const parsed = AircraftProfileSchema.safeParse(profile);
    expect(parsed.success).toBe(true);
  });

  it("validates a user_documented profile using empty moment input mode", () => {
    const profile = makeValidUserDocumentedProfile();
    profile.emptyInputMode = "moment";
    delete profile.emptyArm;
    profile.emptyMoment = 54670;

    const parsed = AircraftProfileSchema.safeParse(profile);
    expect(parsed.success).toBe(true);
  });

  it("rejects a user_documented profile with operating limits or envelopes when sourceReference is missing", () => {
    const profile = makeValidUserDocumentedProfile();
    delete profile.sourceReference;

    const parsed = AircraftProfileSchema.safeParse(profile);
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      expect(
        parsed.error.issues.some((issue) => issue.path.includes("sourceReference"))
      ).toBe(true);
    }
  });

  it("allows an incomplete user profile without limits or envelopes only when marked incomplete_source_data", () => {
    const profile: AircraftProfile = {
      ...makeValidUserDocumentedProfile(),
      validationStatus: "incomplete_source_data",
      weightLimits: {},
      stations: [
        {
          id: "front",
          name: "Front Seats",
          category: "seat",
          arm: 36,
        },
      ],
      cgEnvelopes: [],
    };
    delete profile.sourceReference;

    expect(AircraftProfileSchema.safeParse(profile).success).toBe(true);
  });

  it("rejects blank template before user populates required fields and positive empty weight", () => {
    const blank = createBlankUserProfileTemplate("custom-1");
    expect(AircraftProfileSchema.safeParse(blank).success).toBe(false);
  });

  it("rejects demonstration profile if demoNotice is removed or validationStatus is mismatched", () => {
    const demo = createDemoAircraftProfile();
    demo.demoNotice = "";
    expect(AircraftProfileSchema.safeParse(demo).success).toBe(false);

    const demoWrongStatus = createDemoAircraftProfile();
    demoWrongStatus.validationStatus = "source_referenced";
    expect(AircraftProfileSchema.safeParse(demoWrongStatus).success).toBe(false);
  });

  it("rejects non-positive, NaN, or infinite empty weights and missing authoritative arm/moment", () => {
    const invalidWeights = [0, -500, Number.NaN, Number.POSITIVE_INFINITY];
    for (const emptyWeight of invalidWeights) {
      const profile = makeValidUserDocumentedProfile();
      profile.emptyWeight = emptyWeight;
      expect(AircraftProfileSchema.safeParse(profile).success).toBe(false);
    }

    const missingArm = makeValidUserDocumentedProfile();
    delete missingArm.emptyArm;
    expect(AircraftProfileSchema.safeParse(missingArm).success).toBe(false);

    const missingMoment = makeValidUserDocumentedProfile();
    missingMoment.emptyInputMode = "moment";
    delete missingMoment.emptyMoment;
    expect(AircraftProfileSchema.safeParse(missingMoment).success).toBe(false);
  });

  it("rejects duplicate station IDs and duplicate envelope IDs", () => {
    const dupStation = makeValidUserDocumentedProfile();
    dupStation.stations.push({
      id: "front-row",
      name: "Duplicate",
      category: "seat",
      arm: 50,
    });
    expect(AircraftProfileSchema.safeParse(dupStation).success).toBe(false);

    const dupEnv = makeValidUserDocumentedProfile();
    const firstEnv = dupEnv.cgEnvelopes[0];
    if (firstEnv) {
      dupEnv.cgEnvelopes.push({ ...firstEnv });
    }
    expect(AircraftProfileSchema.safeParse(dupEnv).success).toBe(false);
  });

  it("rejects inconsistent weight limit hierarchies", () => {
    const badRamp = makeValidUserDocumentedProfile();
    badRamp.weightLimits.maxRampWeight = 2200;
    badRamp.weightLimits.maxTakeoffWeight = 2300;
    expect(AircraftProfileSchema.safeParse(badRamp).success).toBe(false);

    const badLanding = makeValidUserDocumentedProfile();
    badLanding.weightLimits.maxLandingWeight = 2400;
    badLanding.weightLimits.maxTakeoffWeight = 2300;
    expect(AircraftProfileSchema.safeParse(badLanding).success).toBe(false);

    const badZfw = makeValidUserDocumentedProfile();
    badZfw.weightLimits.maxZeroFuelWeight = 2400;
    badZfw.weightLimits.maxTakeoffWeight = 2300;
    expect(AircraftProfileSchema.safeParse(badZfw).success).toBe(false);
  });

  it("rejects CG envelopes with fewer than 3 points or collinear zero-area vertices", () => {
    const tooFew = makeValidUserDocumentedProfile();
    if (tooFew.cgEnvelopes[0]) {
      tooFew.cgEnvelopes[0].vertices = [
        { cg: 35, weight: 1500 },
        { cg: 45, weight: 2300 },
      ];
    }
    expect(AircraftProfileSchema.safeParse(tooFew).success).toBe(false);

    const collinear = makeValidUserDocumentedProfile();
    if (collinear.cgEnvelopes[0]) {
      collinear.cgEnvelopes[0].vertices = [
        { cg: 35, weight: 1500 },
        { cg: 40, weight: 2000 },
        { cg: 45, weight: 2500 },
      ];
    }
    expect(AircraftProfileSchema.safeParse(collinear).success).toBe(false);
  });

  it("supports native metric (kg/mm/kg-mm) profiles and rejects mixed unit tuples", () => {
    const metricProfile: AircraftProfile = {
      ...makeValidUserDocumentedProfile(),
      id: "metric-trainer-1",
      units: METRIC_UNITS,
      datumDescription: "Reference datum at firewall (0 mm).",
      emptyWeight: 650,
      emptyArm: 980,
      weightLimits: {
        maxTakeoffWeight: 1050,
      },
      stations: [
        {
          id: "front-row",
          name: "Pilot & Co-Pilot",
          category: "seat",
          arm: 950,
        },
      ],
      cgEnvelopes: [
        {
          id: "normal",
          name: "Normal Envelope",
          vertices: [
            { cg: 890, weight: 650 },
            { cg: 1120, weight: 650 },
            { cg: 1120, weight: 1050 },
            { cg: 940, weight: 1050 },
          ],
        },
      ],
    };

    expect(AircraftProfileSchema.safeParse(metricProfile).success).toBe(true);

    const mixedUnits = {
      ...metricProfile,
      units: {
        system: "metric",
        weight: "kg",
        arm: "in",
        moment: "kg-mm",
      },
    };
    expect(AircraftProfileSchema.safeParse(mixedUnits).success).toBe(false);
  });
});
