export type AviationGlossaryKey =
  | "datum"
  | "arm"
  | "weight"
  | "moment"
  | "emptyWeight"
  | "emptyArm"
  | "emptyMoment"
  | "cg"
  | "zeroFuelWeight"
  | "zeroFuelCg"
  | "maxRampWeight"
  | "maxTakeoffWeight"
  | "maxLandingWeight"
  | "maxZeroFuelWeight"
  | "cgEnvelope"
  | "sourceReference"
  | "stationMaxWeight"
  | "unitSystem"
  | "precision"
  | "loadingItem"
  | "fuelLoad"
  | "reportDate"
  | "simulationOverride"
  | "validationStatus";

export interface AviationGlossaryEntry {
  key: AviationGlossaryKey;
  title: string;
  whatItIs: string;
  whyItMatters: string;
  example: string;
}

export const AVIATION_GLOSSARY: Record<AviationGlossaryKey, AviationGlossaryEntry> = {
  datum: {
    key: "datum",
    title: "Reference Datum",
    whatItIs:
      "An imaginary vertical measurement line chosen by the aircraft maker (such as the engine firewall or nose tip).",
    whyItMatters:
      "Every distance measurement (Arm and CG) starts from this zero point so all balance numbers line up on the same ruler.",
    example: "Firewall = 0 in (0 mm); items ahead of it have negative arms.",
  },
  arm: {
    key: "arm",
    title: "Station Arm (Leverage Distance)",
    whatItIs:
      "How far forward or aft a seat, bag area, or fuel tank sits from the Reference Datum.",
    whyItMatters:
      "Just like a playground seesaw, weight placed farther from the pivot shifts balance much more strongly.",
    example: "Front seats at +37 in (940 mm) vs. aft baggage at +96 in (2,438 mm).",
  },
  weight: {
    key: "weight",
    title: "Load Weight",
    whatItIs:
      "How heavy the aircraft or an individual occupant, bag, cargo box, or fuel load is.",
    whyItMatters:
      "Adding weights together determines whether the aircraft stays below structural limits.",
    example: "Two front occupants weighing 340 lb (154.2 kg) combined.",
  },
  moment: {
    key: "moment",
    title: "Moment (Twisting Force = Weight × Arm)",
    whatItIs:
      "The rotational leverage produced by a weight at a specific arm from the datum.",
    whyItMatters:
      "Moments tell us how hard each load pulls the nose up or down so we can compute the balance point.",
    example: "200 lb at 50 in = 10,000 lb-in moment.",
  },
  emptyWeight: {
    key: "emptyWeight",
    title: "Basic Empty Weight (BEW)",
    whatItIs:
      "The baseline weight of the aircraft itself (airframe, engines, unusable fuel, and installed equipment) with no passengers, bags, or usable fuel.",
    whyItMatters:
      "Every payload item you add stacks on top of Basic Empty Weight to give Total Loaded Weight.",
    example: "Demo AeroTrainer AT-400 empty weight: 1,500 lb (680.4 kg).",
  },
  emptyArm: {
    key: "emptyArm",
    title: "Empty Aircraft CG Arm",
    whatItIs:
      "The balance point location of the empty aircraft measured from the Reference Datum.",
    whyItMatters:
      "Multiplying Basic Empty Weight by Empty Arm sets the starting Empty Moment before loading payload.",
    example: "1,500 lb × 40.0 in = 60,000 lb-in starting moment.",
  },
  emptyMoment: {
    key: "emptyMoment",
    title: "Empty Aircraft Moment",
    whatItIs:
      "The starting rotational leverage of the unladen aircraft recorded on its weighing sheet.",
    whyItMatters:
      "Some aircraft weighing records publish Empty Moment directly instead of Empty Arm; AeroBalance supports either baseline mode.",
    example: "60,000 lb-in (≈ 691,264 kg-mm).",
  },
  cg: {
    key: "cg",
    title: "Center of Gravity (CG)",
    whatItIs:
      "The single longitudinal balance point where the aircraft would balance horizontally if suspended.",
    whyItMatters:
      "Flying with CG too far forward makes steering nose-up sluggish; too far aft can make stability dangerous. Computed as Total Moment ÷ Total Weight.",
    example: "Total Moment 100,440 lb-in ÷ 2,340 lb = 42.92 in CG.",
  },
  zeroFuelWeight: {
    key: "zeroFuelWeight",
    title: "Zero-Fuel Weight (ZFW)",
    whatItIs:
      "Total aircraft weight excluding usable fuel (Empty Weight + passengers + baggage + cargo).",
    whyItMatters:
      "Shows your landing/end-of-flight loading after fuel burns away, helping check whether CG drifts out of limits near empty tanks.",
    example: "Total 2,340 lb minus 240 lb fuel = 2,100 lb Zero-Fuel Weight.",
  },
  zeroFuelCg: {
    key: "zeroFuelCg",
    title: "Zero-Fuel CG",
    whatItIs: "Where the Center of Gravity moves once all usable fuel is burned off.",
    whyItMatters:
      "An aircraft can start balanced at takeoff yet drift nose-heavy or tail-heavy as fuel is consumed in flight.",
    example: "Compare Loaded CG (solid dot) with Zero-Fuel CG (diamond) on the chart.",
  },
  maxRampWeight: {
    key: "maxRampWeight",
    title: "Maximum Ramp / Taxi Weight",
    whatItIs:
      "Highest approved weight while parked or taxiing prior to burning start/taxi fuel.",
    whyItMatters:
      "Must be equal to or greater than Maximum Takeoff Weight when specified in aircraft documentation.",
    example: "Demo ceiling: 2,565 lb (1,163.5 kg).",
  },
  maxTakeoffWeight: {
    key: "maxTakeoffWeight",
    title: "Maximum Takeoff Weight (MTOW)",
    whatItIs: "Heaviest weight permitted for takeoff climb and performance compliance.",
    whyItMatters:
      "Exceeding MTOW lengthens takeoff roll, lowers climb rate, and increases wing structural loads.",
    example: "Demo limit: 2,550 lb (1,156.7 kg).",
  },
  maxLandingWeight: {
    key: "maxLandingWeight",
    title: "Maximum Landing Weight (MLW)",
    whatItIs:
      "Highest structural weight permitted for touchdown stresses on the landing gear.",
    whyItMatters:
      "Higher-weight landings require extra structural margin and longer braking distance.",
    example: "Demo limit: 2,450 lb (1,111.3 kg).",
  },
  maxZeroFuelWeight: {
    key: "maxZeroFuelWeight",
    title: "Maximum Zero-Fuel Weight (MZFW)",
    whatItIs: "Maximum payload + empty weight allowed without wing fuel relief.",
    whyItMatters:
      "Fuel inside wings supports lift near the wing root, whereas cabin payload pulls downward from the fuselage.",
    example: "Demo limit: 2,250 lb (1,020.6 kg).",
  },
  cgEnvelope: {
    key: "cgEnvelope",
    title: "CG Operating Envelope",
    whatItIs:
      "A closed polygon chart defining safe combinations of aircraft Weight (vertical axis) and CG position (horizontal axis).",
    whyItMatters:
      "Allowable forward/aft CG limits change with weight; AeroBalance tests the exact polygon boundary rather than oversimple single min/max numbers.",
    example: "Both weight and CG must land inside or on the boundary edge.",
  },
  sourceReference: {
    key: "sourceReference",
    title: "Documentation Source & Revision",
    whatItIs:
      "The Pilot Operating Handbook (POH), Aircraft Flight Manual (AFM), or weighing sheet proving where real numbers came from.",
    whyItMatters:
      "AeroBalance refuses to invent real aircraft limits; user-entered airframes require traceable documentation before limit checks can evaluate.",
    example: "Fictional training airframes are labeled Demo Data — Not For Flight.",
  },
  stationMaxWeight: {
    key: "stationMaxWeight",
    title: "Compartment / Station Weight Limit",
    whatItIs:
      "Maximum structural load a specific floor area, seat belt, nose bay, or baggage bin can safely carry.",
    whyItMatters:
      "Even if total aircraft weight is legal, overloading a local baggage shelf can damage floors or mounts.",
    example: "Aft baggage compartment max 120 lb (54.4 kg).",
  },
  unitSystem: {
    key: "unitSystem",
    title: "Global Measurement Units (Imperial / Metric)",
    whatItIs:
      "Switches displayed and editable numbers between Imperial (lb, in, lb-in) and Metric (kg, mm, kg-mm).",
    whyItMatters:
      "Mathematical precision stays exact internally using international factors (1 lb = 0.45359237 kg, 1 in = 25.4 mm) without mixing units inside calculations.",
    example: "1,500.0 lb displays cleanly as 680.4 kg.",
  },
  precision: {
    key: "precision",
    title: "Global Display Rounding Precision",
    whatItIs:
      "Controls how many decimal places appear across cards, tables, diagrams, charts, and PDF reports.",
    whyItMatters:
      "Internal math always retains full IEEE-754 precision; rounding happens strictly at display time to avoid cumulative math drift.",
    example: "CG precision 2 shows 42.92 in; precision 3 shows 42.923 in.",
  },
  loadingItem: {
    key: "loadingItem",
    title: "Payload / Loading Item",
    whatItIs:
      "An individual passenger, crew member, bag, cargo parcel, or usable fuel load assigned to a station (or custom arm).",
    whyItMatters:
      "Toggling items on/off lets students see immediately how shifting one bag forward or aft moves CG.",
    example: "Uncheck Rear Passengers to see CG move forward.",
  },
  fuelLoad: {
    key: "fuelLoad",
    title: "Usable Fuel Load",
    whatItIs:
      "Weight of burnable fuel onboard; separated from payload to compute Zero-Fuel Weight and Zero-Fuel CG.",
    whyItMatters:
      "Watching Loaded CG vs. Zero-Fuel CG reveals whether fuel burn will shift the aircraft toward forward or aft limits.",
    example: "Usable fuel at 240 lb (108.9 kg) on wing station.",
  },
  reportDate: {
    key: "reportDate",
    title: "Study / Revision Date",
    whatItIs:
      "Calendar date recorded for a POH/AFM revision or educational weight-and-balance study printout.",
    whyItMatters:
      "Keeps printed study sheets and profile documentation organized with clear version dates.",
    example: "Select today or handbook effective date using the calendar picker.",
  },
  simulationOverride: {
    key: "simulationOverride",
    title: "Temporary Session Override",
    whatItIs:
      "An in-session modification to Basic Empty Weight or Arm for 'what-if' classroom practice.",
    whyItMatters:
      "Lets students explore weighing-sheet changes without permanently overwriting the saved Aircraft Profile template.",
    example: "Click 'Reset Baseline to Profile' anytime to restore saved values.",
  },
  validationStatus: {
    key: "validationStatus",
    title: "Limit Evaluation Status",
    whatItIs:
      "Shows separately whether math succeeded, weight limits passed/failed, and whether CG stays inside a valid envelope polygon.",
    whyItMatters:
      "If envelope or weight source data is missing, AeroBalance reports 'Cannot Evaluate' instead of a misleading pass.",
    example: "Mathematical CG is never mistaken for legal flight airworthiness.",
  },
};
