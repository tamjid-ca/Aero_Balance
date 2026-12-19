import { AircraftProfileSchema } from "./schemas";
import { IMPERIAL_UNITS, type AircraftProfile } from "./types";

export const FICTIONAL_DEMO_BADGE_TEXT = "FICTIONAL DEMO DATA — NOT FOR FLIGHT";

const DEMO_AEROTRAINER_AT400_RAW: AircraftProfile = {
  id: "demo-aerotrainer-at400",
  name: "AeroTrainer AT-400 (Fictional Demo)",
  variantOrModel: "AT-400-SIM (Synthetic Educational Model)",
  category: "single_engine",
  dataClassification: "demonstration",
  validationStatus: "demo_synthetic",
  dataRevision: "Demo v1.0 (Synthetic)",
  units: IMPERIAL_UNITS,
  datumDescription:
    "Fictional training datum: 0.0 in at Cabin Firewall (negative arms are forward; positive arms are aft).",
  emptyWeight: 1500,
  emptyInputMode: "arm",
  emptyArm: 40,
  weightLimits: {
    maxRampWeight: 2520,
    maxTakeoffWeight: 2500,
    maxLandingWeight: 2500,
    maxZeroFuelWeight: 2250,
  },
  stations: [
    {
      id: "nose-bay",
      name: "Forward Nose Equipment Bay (Demo)",
      category: "cargo",
      arm: -15,
      maxWeight: 80,
      notes: "Illustrates negative arm forward of the firewall datum.",
      layoutSlot: "nose-bay",
    },
    {
      id: "front-seats",
      name: "Pilot & Front Passenger",
      category: "seat",
      arm: 36,
      maxWeight: 420,
      layoutSlot: "front-row",
    },
    {
      id: "rear-seats",
      name: "Rear Passengers (Row 2)",
      category: "seat",
      arm: 72,
      maxWeight: 400,
      layoutSlot: "aft-row",
    },
    {
      id: "wing-fuel",
      name: "Main Wing Fuel Tanks",
      category: "fuel",
      arm: 48,
      maxWeight: 300,
      notes: "Synthetic capacity for educational fuel-burn simulation (lb).",
      layoutSlot: "wing-tanks",
    },
    {
      id: "aft-baggage",
      name: "Aft Baggage Compartment",
      category: "baggage",
      arm: 96,
      maxWeight: 120,
      layoutSlot: "aft-baggage",
    },
  ],
  cgEnvelopes: [
    {
      id: "normal-demo",
      name: "Normal Training Envelope (Fictional Demo)",
      applicableConditions:
        "Synthetic tapered polygonal boundary created purely for classroom demonstration.",
      vertices: [
        { cg: 35, weight: 1500 },
        { cg: 35, weight: 2000 },
        { cg: 39, weight: 2500 },
        { cg: 48, weight: 2500 },
        { cg: 48, weight: 1500 },
      ],
    },
  ],
  demoNotice:
    "FICTIONAL DEMONSTRATION DATA — NOT FOR FLIGHT. Synthetic round numbers created solely to teach weight, moment, signed arms, and polygonal CG envelopes.",
  notes:
    "Includes a negative forward station (-15 in) and tapered forward CG limit (35 in to 39 in) for educational illustration.",
};

/**
 * Returns a fresh clone of the bundled fictional demonstration aircraft profile
 * validated through AircraftProfileSchema.
 */
export function createDemoAircraftProfile(): AircraftProfile {
  return AircraftProfileSchema.parse(structuredClone(DEMO_AEROTRAINER_AT400_RAW));
}

/**
 * Creates a blank editable template for user-documented profiles.
 */
export function createBlankUserProfileTemplate(id: string): AircraftProfile {
  return {
    id,
    name: "",
    variantOrModel: "",
    category: "single_engine",
    dataClassification: "user_documented",
    validationStatus: "source_referenced",
    dataRevision: "",
    units: IMPERIAL_UNITS,
    datumDescription: "",
    emptyWeight: 0,
    emptyInputMode: "arm",
    emptyArm: 0,
    weightLimits: {},
    stations: [
      {
        id: "front-seats",
        name: "Pilot & Front Seat",
        category: "seat",
        arm: 0,
      },
    ],
    cgEnvelopes: [],
    sourceReference: {
      documentTitle: "",
      issuingAuthority: "",
      revisionOrDate: "",
      pageOrSection: "",
      aircraftModelVariant: "",
      applicabilityNotes: "",
    },
    notes: "",
  };
}
