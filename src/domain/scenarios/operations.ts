import type { AircraftProfile } from "@/domain/aircraft";
import { calculateWeightAndBalance, normalizeSignedZero } from "@/domain/calculations";
import { evaluateWeightAndBalance } from "@/domain/envelope";
import {
  addLoadingItem,
  createZeroedItemsForProfile,
  removeLoadingItem,
  toggleLoadingItem,
  updateLoadingItem,
  type LoadingItem,
} from "@/domain/loading";
import type {
  LoadingScenario,
  ScenarioBaselineOverride,
  ScenarioComparisonEntry,
  ScenarioComparisonResult,
  ScenarioEvaluationSnapshot,
  ScenarioStationDelta,
} from "./types";

const DEFAULT_PRESET_TIMESTAMP = "2026-12-17T00:00:00.000Z";

export function cloneLoadingItem(item: LoadingItem): LoadingItem {
  return { ...item };
}

export function cloneBaselineOverride(
  override: ScenarioBaselineOverride | null
): ScenarioBaselineOverride | null {
  return override ? { ...override } : null;
}

export function cloneScenario(scenario: LoadingScenario): LoadingScenario {
  return {
    ...scenario,
    baselineOverride: cloneBaselineOverride(scenario.baselineOverride),
    items: scenario.items.map(cloneLoadingItem),
  };
}

export interface CreateScenarioInput {
  id: string;
  name: string;
  description?: string;
  aircraftProfileId: string;
  selectedEnvelopeId?: string;
  baselineOverride?: ScenarioBaselineOverride | null;
  items?: readonly LoadingItem[];
  profileForDefaults?: AircraftProfile;
  isDemoPreset?: boolean;
  nowIso?: string;
}

/**
 * Creates a cleanly isolated scenario without sharing array or item references.
 */
export function createScenario(input: CreateScenarioInput): LoadingScenario {
  const timestamp = input.nowIso ?? new Date().toISOString();
  const initialItems = input.items
    ? input.items.map(cloneLoadingItem)
    : input.profileForDefaults
      ? createZeroedItemsForProfile(input.profileForDefaults)
      : [];

  return {
    id: input.id,
    name: input.name.trim() || "Untitled Scenario",
    description: input.description?.trim() || undefined,
    aircraftProfileId: input.aircraftProfileId,
    selectedEnvelopeId: input.selectedEnvelopeId,
    baselineOverride: cloneBaselineOverride(input.baselineOverride ?? null),
    items: initialItems,
    isDemoPreset: input.isDemoPreset ?? false,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

export interface DuplicateScenarioOptions {
  newId: string;
  name?: string;
  nowIso?: string;
}

/**
 * Produces an independent copy of a scenario with fresh item IDs so sibling edits stay isolated.
 */
export function duplicateScenario(
  source: LoadingScenario,
  options: DuplicateScenarioOptions
): LoadingScenario {
  const timestamp = options.nowIso ?? new Date().toISOString();
  const clonedItems = source.items.map((item, index) => ({
    ...cloneLoadingItem(item),
    id: `${options.newId}-item-${index + 1}`,
  }));

  return {
    id: options.newId,
    name: (options.name ?? `${source.name} (Copy)`).trim(),
    description: source.description,
    aircraftProfileId: source.aircraftProfileId,
    selectedEnvelopeId: source.selectedEnvelopeId,
    baselineOverride: cloneBaselineOverride(source.baselineOverride),
    items: clonedItems,
    isDemoPreset: false,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

export type UpdateScenarioPatch = Partial<
  Pick<
    LoadingScenario,
    "name" | "description" | "selectedEnvelopeId" | "baselineOverride" | "items"
  >
>;

export function updateScenario(
  scenario: LoadingScenario,
  patch: UpdateScenarioPatch,
  nowIso?: string
): LoadingScenario {
  const nextName =
    patch.name !== undefined ? patch.name.trim() || scenario.name : scenario.name;

  return {
    ...scenario,
    name: nextName,
    description:
      patch.description !== undefined
        ? patch.description.trim() || undefined
        : scenario.description,
    selectedEnvelopeId:
      patch.selectedEnvelopeId !== undefined
        ? patch.selectedEnvelopeId
        : scenario.selectedEnvelopeId,
    baselineOverride:
      patch.baselineOverride !== undefined
        ? cloneBaselineOverride(patch.baselineOverride)
        : cloneBaselineOverride(scenario.baselineOverride),
    items:
      patch.items !== undefined
        ? patch.items.map(cloneLoadingItem)
        : scenario.items.map(cloneLoadingItem),
    updatedAt: nowIso ?? new Date().toISOString(),
  };
}

export function addScenarioItem(
  scenario: LoadingScenario,
  newItem: LoadingItem,
  nowIso?: string
): LoadingScenario {
  return updateScenario(
    scenario,
    { items: addLoadingItem(scenario.items, cloneLoadingItem(newItem)) },
    nowIso
  );
}

export function updateScenarioItem(
  scenario: LoadingScenario,
  itemId: string,
  patch: Partial<Omit<LoadingItem, "id">>,
  nowIso?: string
): LoadingScenario {
  return updateScenario(
    scenario,
    { items: updateLoadingItem(scenario.items, itemId, patch) },
    nowIso
  );
}

export function removeScenarioItem(
  scenario: LoadingScenario,
  itemId: string,
  nowIso?: string
): LoadingScenario {
  return updateScenario(
    scenario,
    { items: removeLoadingItem(scenario.items, itemId) },
    nowIso
  );
}

export function toggleScenarioItem(
  scenario: LoadingScenario,
  itemId: string,
  enabled?: boolean,
  nowIso?: string
): LoadingScenario {
  return updateScenario(
    scenario,
    { items: toggleLoadingItem(scenario.items, itemId, enabled) },
    nowIso
  );
}

/**
 * Returns an effective AircraftProfile with scenario baseline overrides applied without mutating input.
 */
export function resolveScenarioEffectiveProfile(
  profile: AircraftProfile,
  scenario: LoadingScenario
): AircraftProfile {
  if (!scenario.baselineOverride) {
    return profile;
  }
  return {
    ...profile,
    emptyWeight: scenario.baselineOverride.emptyWeight,
    emptyInputMode: scenario.baselineOverride.emptyInputMode,
    emptyArm: scenario.baselineOverride.emptyArm,
    emptyMoment: scenario.baselineOverride.emptyMoment,
  };
}

/**
 * Evaluates a single scenario strictly through calculateWeightAndBalance and evaluateWeightAndBalance.
 */
export function evaluateScenarioSnapshot(
  scenario: LoadingScenario,
  profile: AircraftProfile | undefined
): ScenarioEvaluationSnapshot {
  const safeScenario = cloneScenario(scenario);
  if (!profile || profile.id !== scenario.aircraftProfileId) {
    return {
      scenario: safeScenario,
      profileFound: false,
      effectiveProfile: null,
      calculation: null,
      evaluation: null,
    };
  }

  const effectiveProfile = resolveScenarioEffectiveProfile(profile, safeScenario);
  const calculation = calculateWeightAndBalance(effectiveProfile, safeScenario.items);
  const evaluation = evaluateWeightAndBalance(effectiveProfile, calculation, {
    selectedEnvelopeId: safeScenario.selectedEnvelopeId,
  });

  return {
    scenario: safeScenario,
    profileFound: true,
    effectiveProfile,
    calculation,
    evaluation,
  };
}

function diffOrNull(a: number | null, b: number | null): number | null {
  if (a === null || b === null || !Number.isFinite(a) || !Number.isFinite(b)) {
    return null;
  }
  const delta = a - b;
  return Number.isFinite(delta) ? normalizeSignedZero(delta) : null;
}

function buildStationDeltas(
  baseline: ScenarioEvaluationSnapshot,
  target: ScenarioEvaluationSnapshot
): ScenarioStationDelta[] {
  if (
    !baseline.effectiveProfile ||
    !target.effectiveProfile ||
    baseline.calculation?.status !== "valid" ||
    target.calculation?.status !== "valid"
  ) {
    return [];
  }

  const baseByStation = new Map(
    baseline.calculation.stationTotals.map((st) => [st.stationId, st.totalWeight])
  );
  const targetByStation = new Map(
    target.calculation.stationTotals.map((st) => [st.stationId, st.totalWeight])
  );

  return baseline.effectiveProfile.stations.map((station) => {
    const baselineWeight = baseByStation.get(station.id) ?? 0;
    const targetWeight = targetByStation.get(station.id) ?? 0;
    return {
      stationId: station.id,
      stationName: station.name,
      arm: station.arm,
      baselineWeight,
      targetWeight,
      weightDelta: normalizeSignedZero(targetWeight - baselineWeight),
    };
  });
}

/**
 * Compares a collection of scenarios against a selected baseline scenario.
 * Never mixes different aircraft profiles, datums, or unit systems.
 */
export function compareScenarios(
  baselineScenario: LoadingScenario,
  targetScenarios: readonly LoadingScenario[],
  profiles: readonly AircraftProfile[]
): ScenarioComparisonResult {
  const profileMap = new Map(profiles.map((p) => [p.id, p]));
  const baseline = evaluateScenarioSnapshot(
    baselineScenario,
    profileMap.get(baselineScenario.aircraftProfileId)
  );

  const entries: ScenarioComparisonEntry[] = targetScenarios.map((scenario) => {
    const snapshot = evaluateScenarioSnapshot(
      scenario,
      profileMap.get(scenario.aircraftProfileId)
    );
    const isBaseline = scenario.id === baselineScenario.id;

    let incompatibilityReason: string | undefined;
    if (!baseline.profileFound || !baseline.effectiveProfile) {
      incompatibilityReason =
        "Baseline scenario references an unavailable aircraft profile.";
    } else if (!snapshot.profileFound || !snapshot.effectiveProfile) {
      incompatibilityReason = "Scenario references an unavailable aircraft profile.";
    } else if (scenario.aircraftProfileId !== baselineScenario.aircraftProfileId) {
      incompatibilityReason =
        "Cannot compare weight or CG deltas across different aircraft profiles or datums.";
    } else if (
      baseline.effectiveProfile.units.weight !==
        snapshot.effectiveProfile.units.weight ||
      baseline.effectiveProfile.units.arm !== snapshot.effectiveProfile.units.arm
    ) {
      incompatibilityReason =
        "Incompatible measurement units prevent direct comparison.";
    }

    const compatible = incompatibilityReason === undefined;
    const baseCalc =
      baseline.calculation?.status === "valid" ? baseline.calculation : null;
    const targetCalc =
      snapshot.calculation?.status === "valid" ? snapshot.calculation : null;

    const canDiffMath = compatible && baseCalc !== null && targetCalc !== null;

    const weightDelta = canDiffMath
      ? diffOrNull(targetCalc.totalWeight, baseCalc.totalWeight)
      : null;
    const momentDelta = canDiffMath
      ? diffOrNull(targetCalc.totalMoment, baseCalc.totalMoment)
      : null;
    const cgDelta = canDiffMath ? diffOrNull(targetCalc.cg, baseCalc.cg) : null;
    const zeroFuelWeightDelta = canDiffMath
      ? diffOrNull(targetCalc.zeroFuelWeight, baseCalc.zeroFuelWeight)
      : null;
    const zeroFuelCgDelta = canDiffMath
      ? diffOrNull(targetCalc.zeroFuelCg, baseCalc.zeroFuelCg)
      : null;

    const stationDeltas = compatible ? buildStationDeltas(baseline, snapshot) : [];

    const baseEval = baseline.evaluation;
    const targetEval = snapshot.evaluation;
    const statusDiff = {
      calculationChanged:
        baseEval !== null &&
        targetEval !== null &&
        baseEval.calculationState !== targetEval.calculationState,
      weightLimitsChanged:
        baseEval !== null &&
        targetEval !== null &&
        baseEval.weightLimitsState !== targetEval.weightLimitsState,
      cgEnvelopeChanged:
        baseEval !== null &&
        targetEval !== null &&
        baseEval.cgEnvelopeState !== targetEval.cgEnvelopeState,
    };

    return {
      scenario: snapshot.scenario,
      snapshot,
      isBaseline,
      compatible,
      incompatibilityReason,
      weightDelta,
      momentDelta,
      cgDelta,
      zeroFuelWeightDelta,
      zeroFuelCgDelta,
      stationDeltas,
      statusDiff,
    };
  });

  return { baseline, entries };
}

/**
 * Generates clearly labeled synthetic training scenarios exclusively for the
 * bundled fictional demonstration profile. Returns [] for real/user profiles.
 */
export function createDemoScenarioPresets(
  profile: AircraftProfile,
  nowIso: string = DEFAULT_PRESET_TIMESTAMP
): LoadingScenario[] {
  if (
    profile.dataClassification !== "demonstration" ||
    profile.id !== "demo-aerotrainer-at400"
  ) {
    return [];
  }

  const envelopeId = profile.cgEnvelopes[0]?.id;

  const makeItems = (
    prefix: string,
    weightsByStation: Record<string, number>
  ): LoadingItem[] =>
    profile.stations.map((station, index) => ({
      id: `${prefix}-${station.id}-${index + 1}`,
      label: station.name,
      category: station.category,
      stationId: station.id,
      weight: weightsByStation[station.id] ?? 0,
      weightUnit: profile.units.weight,
      armUnit: profile.units.arm,
      enabled: true,
      notes: station.notes,
    }));

  return [
    createScenario({
      id: "demo-scenario-balanced",
      name: "Dual Training — Balanced (Fictional Demo)",
      description:
        "Synthetic baseline loading keeping total weight (2,130 lb) and CG (40.54 in) well inside the demo envelope.",
      aircraftProfileId: profile.id,
      selectedEnvelopeId: envelopeId,
      baselineOverride: null,
      items: makeItems("demo-bal", {
        "nose-bay": 20,
        "front-seats": 340,
        "rear-seats": 0,
        "wing-fuel": 240,
        "aft-baggage": 30,
      }),
      isDemoPreset: true,
      nowIso,
    }),
    createScenario({
      id: "demo-scenario-forward",
      name: "Forward Ballast — Empty Rear Study (Fictional Demo)",
      description:
        "Demonstrates forward CG shift (37.92 in) caused by nose compartment loading (-15 in negative arm) with empty rear seats.",
      aircraftProfileId: profile.id,
      selectedEnvelopeId: envelopeId,
      baselineOverride: null,
      items: makeItems("demo-fwd", {
        "nose-bay": 75,
        "front-seats": 340,
        "rear-seats": 0,
        "wing-fuel": 150,
        "aft-baggage": 0,
      }),
      isDemoPreset: true,
      nowIso,
    }),
    createScenario({
      id: "demo-scenario-aft-cg",
      name: "Aft-Loaded CG Study (Fictional Demo)",
      description:
        "Demonstrates why staying under MTOW (2,300 lb < 2,500 lb) can still exceed the aft CG boundary (48.31 in > 48.00 in).",
      aircraftProfileId: profile.id,
      selectedEnvelopeId: envelopeId,
      baselineOverride: null,
      items: makeItems("demo-aft", {
        "nose-bay": 0,
        "front-seats": 180,
        "rear-seats": 380,
        "wing-fuel": 120,
        "aft-baggage": 120,
      }),
      isDemoPreset: true,
      nowIso,
    }),
  ];
}
