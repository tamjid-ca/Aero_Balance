import {
  AIRCRAFT_CATEGORY_LABELS,
  FICTIONAL_DEMO_BADGE_TEXT,
  STATION_CATEGORY_LABELS,
  type AircraftProfile,
} from "@/domain/aircraft";
import {
  formatArmInPreference,
  formatCgInPreference,
  formatMomentInPreference,
  formatWeightInPreference,
  convertArmForDisplay,
  convertWeightForDisplay,
  resolveDisplayUnits,
  type DisplayUnitPreference,
  type WeightAndBalanceResult,
} from "@/domain/calculations";
import type { LoadingEvaluationResult } from "@/domain/envelope";
import type { LoadingItem } from "@/domain/loading";
import type {
  ReportDocumentModel,
  ReportEnvelopePlotData,
  ReportLoadingRow,
  ReportWeightLimitRow,
} from "./types";

function mapCalcLabel(status: LoadingEvaluationResult["calculationState"]): string {
  switch (status) {
    case "completed":
      return "Calculation Completed";
    case "invalid_total_weight":
      return "Invalid Total Weight";
    case "unit_mismatch":
      return "Unit Mismatch";
    case "invalid_input":
      return "Invalid Input";
  }
}

function mapWeightLimitsLabel(
  status: LoadingEvaluationResult["weightLimitsState"]
): string {
  switch (status) {
    case "within_limits":
      return "Within Configured Limits";
    case "exceeds_limits":
      return "Exceeds Configured Limits";
    case "unavailable":
      return "Unavailable (No Limits Configured)";
    case "not_evaluated":
      return "Not Evaluated";
  }
}

function mapEnvelopeLabel(status: LoadingEvaluationResult["cgEnvelopeState"]): string {
  switch (status) {
    case "inside_envelope":
      return "Inside Configured Envelope";
    case "outside_envelope":
      return "Outside Configured Envelope";
    case "unavailable":
      return "Unavailable (No Valid Envelope)";
    case "not_evaluated":
      return "Not Evaluated";
  }
}

function mapSourceLabel(status: LoadingEvaluationResult["sourceDataState"]): string {
  switch (status) {
    case "demonstration_synthetic":
      return "Fictional Synthetic Demo Data";
    case "source_referenced":
      return "User Source-Referenced Data";
    case "incomplete_source_data":
      return "Incomplete Source Documentation";
  }
}

function mapValidationStatusText(profile: AircraftProfile): string {
  switch (profile.validationStatus) {
    case "demo_synthetic":
      return "Demonstration / Synthetic Data Only";
    case "source_referenced":
      return "User Source-Referenced (Unverified by Software)";
    case "incomplete_source_data":
      return "Incomplete Source Documentation";
  }
}

export interface BuildReportDocumentInput {
  profile: AircraftProfile;
  configurationName: string;
  configurationDescription?: string;
  items: readonly LoadingItem[];
  calculationResult: WeightAndBalanceResult;
  evaluationResult: LoadingEvaluationResult;
  selectedEnvelopeId?: string;
  unitSystem?: DisplayUnitPreference;
  weightDecimals?: 0 | 1 | 2;
  cgDecimals?: 1 | 2 | 3;
  studyDate?: string;
  generatedAt?: Date;
}

/**
 * Transforms verified calculation & evaluation engine outputs into an immutable,
 * presentation-consistent report model without re-computing math formulas.
 */
export function buildReportDocumentModel(
  input: BuildReportDocumentInput
): ReportDocumentModel {
  const {
    profile,
    configurationName,
    configurationDescription,
    items,
    calculationResult,
    evaluationResult,
    selectedEnvelopeId,
    unitSystem,
    weightDecimals = 1,
    cgDecimals = 2,
    studyDate,
    generatedAt = new Date(),
  } = input;

  const effectivePreference: DisplayUnitPreference =
    unitSystem ??
    (profile.units.system === "metric" ? "metric_kg_mm" : "imperial_lb_in");
  const displayUnits = resolveDisplayUnits(effectivePreference);
  const momentDecimals = weightDecimals === 2 ? 1 : 0;

  const isDemo = profile.dataClassification === "demonstration";
  const units = profile.units;
  const isCalcValid = calculationResult.status === "valid";

  const generatedAtIso = generatedAt.toISOString();
  const timestampStr = `${generatedAtIso.slice(0, 10)} ${generatedAtIso.slice(11, 19)} UTC`;
  const generatedAtDisplay = studyDate?.trim()
    ? `Study Date: ${studyDate.trim()} | Generated: ${timestampStr}`
    : timestampStr;

  const stationById = new Map(profile.stations.map((s) => [s.id, s]));
  const calculatedItemMap = new Map(
    isCalcValid ? calculationResult.items.map((item) => [item.id, item]) : []
  );

  const loadingRows: ReportLoadingRow[] = items.map((item) => {
    const calcItem = calculatedItemMap.get(item.id);
    const station = item.stationId ? stationById.get(item.stationId) : undefined;
    const arm = calcItem ? calcItem.arm : station ? station.arm : item.customArm;

    return {
      id: item.id,
      label: item.label,
      categoryLabel: STATION_CATEGORY_LABELS[item.category],
      stationLabel: station
        ? station.name
        : item.stationId === null
          ? "Custom Arm"
          : "Unknown Station",
      armFormatted: formatArmInPreference(
        arm,
        units.arm,
        effectivePreference,
        cgDecimals
      ),
      weightFormatted: formatWeightInPreference(
        item.weight,
        units.weight,
        effectivePreference,
        weightDecimals
      ),
      momentFormatted: !item.enabled
        ? "Excluded"
        : calcItem
          ? formatMomentInPreference(
              calcItem.moment,
              units.moment,
              effectivePreference,
              momentDecimals
            )
          : "Invalid",
      enabled: item.enabled,
    };
  });

  const weightCheckRows: ReportWeightLimitRow[] = evaluationResult.weightChecks.map(
    (chk) => ({
      label: chk.label,
      actualFormatted: formatWeightInPreference(
        chk.actualWeight,
        units.weight,
        effectivePreference,
        weightDecimals
      ),
      limitFormatted:
        chk.maxWeight !== null
          ? formatWeightInPreference(
              chk.maxWeight,
              units.weight,
              effectivePreference,
              0
            )
          : "Not configured",
      statusLabel:
        chk.status === "within"
          ? "Within"
          : chk.status === "exceeded"
            ? "Exceeded"
            : "Not Configured",
    })
  );

  const selectedEnvelope =
    profile.cgEnvelopes.find((e) => e.id === selectedEnvelopeId) ??
    profile.cgEnvelopes[0];
  const primaryEval = evaluationResult.primaryEnvelopeResult;
  const bounds = primaryEval?.boundsAtCurrentWeight;

  const boundsText =
    primaryEval?.geometryValid &&
    bounds?.withinWeightRange &&
    bounds.forwardCg !== null &&
    bounds.aftCg !== null
      ? `${formatCgInPreference(bounds.forwardCg, units.arm, effectivePreference, cgDecimals)} to ${formatCgInPreference(bounds.aftCg, units.arm, effectivePreference, cgDecimals)} at ${formatWeightInPreference(calculationResult.totalWeight, units.weight, effectivePreference, weightDecimals)}`
      : primaryEval?.geometryValid && bounds && !bounds.withinWeightRange
        ? "Current weight lies outside envelope vertical weight span"
        : "No valid envelope bounds available";

  const envelopePlot: ReportEnvelopePlotData = {
    available: Boolean(selectedEnvelope && primaryEval?.geometryValid),
    envelopeName: selectedEnvelope?.name,
    applicableConditions: selectedEnvelope?.applicableConditions,
    weightUnit: displayUnits.weight,
    armUnit: displayUnits.arm,
    polygon:
      selectedEnvelope && primaryEval?.geometryValid
        ? selectedEnvelope.vertices.map((v) => ({
            cg: convertArmForDisplay(v.cg, units.arm, effectivePreference) ?? v.cg,
            weight:
              convertWeightForDisplay(v.weight, units.weight, effectivePreference) ??
              v.weight,
          }))
        : [],
    currentPoint:
      isCalcValid &&
      calculationResult.cg !== null &&
      calculationResult.totalWeight !== null
        ? {
            cg:
              convertArmForDisplay(
                calculationResult.cg,
                units.arm,
                effectivePreference
              ) ?? calculationResult.cg,
            weight:
              convertWeightForDisplay(
                calculationResult.totalWeight,
                units.weight,
                effectivePreference
              ) ?? calculationResult.totalWeight,
            inside: evaluationResult.cgEnvelopeState === "inside_envelope",
          }
        : undefined,
    zeroFuelPoint:
      isCalcValid &&
      calculationResult.zeroFuelCg !== null &&
      calculationResult.zeroFuelWeight !== null
        ? {
            cg:
              convertArmForDisplay(
                calculationResult.zeroFuelCg,
                units.arm,
                effectivePreference
              ) ?? calculationResult.zeroFuelCg,
            weight:
              convertWeightForDisplay(
                calculationResult.zeroFuelWeight,
                units.weight,
                effectivePreference
              ) ?? calculationResult.zeroFuelWeight,
          }
        : undefined,
    maxTakeoffWeight:
      profile.weightLimits.maxTakeoffWeight !== undefined
        ? (convertWeightForDisplay(
            profile.weightLimits.maxTakeoffWeight,
            units.weight,
            effectivePreference
          ) ?? profile.weightLimits.maxTakeoffWeight)
        : undefined,
    boundsText,
    statusLabel: mapEnvelopeLabel(evaluationResult.cgEnvelopeState),
  };

  return {
    applicationName: "AeroBalance – Aircraft Weight & Balance Simulator",
    reportTitle: "Educational Weight & Balance Summary Report",
    configurationName: configurationName.trim() || "Active Loading Configuration",
    configurationDescription: configurationDescription?.trim() || undefined,
    generatedAtIso,
    generatedAtDisplay,
    aircraft: {
      id: profile.id,
      name: profile.name,
      variantOrModel: profile.variantOrModel,
      categoryLabel: AIRCRAFT_CATEGORY_LABELS[profile.category],
      dataRevision: profile.dataRevision,
      datumDescription: profile.datumDescription,
      isDemo,
      classificationBadge: isDemo
        ? FICTIONAL_DEMO_BADGE_TEXT
        : "USER SOURCE-REFERENCED PROFILE",
      validationStatusLabel: mapValidationStatusText(profile),
      demoNotice: profile.demoNotice,
      sourceReference: profile.sourceReference,
    },
    baseline: {
      emptyWeightFormatted: isCalcValid
        ? formatWeightInPreference(
            calculationResult.emptyWeight,
            units.weight,
            effectivePreference,
            weightDecimals
          )
        : formatWeightInPreference(
            profile.emptyWeight,
            units.weight,
            effectivePreference,
            weightDecimals
          ),
      emptyArmFormatted: isCalcValid
        ? formatArmInPreference(
            calculationResult.emptyArm,
            units.arm,
            effectivePreference,
            cgDecimals
          )
        : formatArmInPreference(
            profile.emptyArm,
            units.arm,
            effectivePreference,
            cgDecimals
          ),
      emptyMomentFormatted: isCalcValid
        ? formatMomentInPreference(
            calculationResult.emptyMoment,
            units.moment,
            effectivePreference,
            momentDecimals
          )
        : formatMomentInPreference(
            profile.emptyMoment,
            units.moment,
            effectivePreference,
            momentDecimals
          ),
      emptyInputModeLabel:
        profile.emptyInputMode === "arm"
          ? `Authoritative Empty Arm (${displayUnits.weight} × ${displayUnits.arm})`
          : "Authoritative Empty Moment",
    },
    loadingRows,
    totals: {
      isCalcValid,
      totalWeightFormatted: isCalcValid
        ? formatWeightInPreference(
            calculationResult.totalWeight,
            units.weight,
            effectivePreference,
            weightDecimals
          )
        : "Invalid",
      totalMomentFormatted: isCalcValid
        ? formatMomentInPreference(
            calculationResult.totalMoment,
            units.moment,
            effectivePreference,
            momentDecimals
          )
        : "Invalid",
      cgFormatted: isCalcValid
        ? formatCgInPreference(
            calculationResult.cg,
            units.arm,
            effectivePreference,
            cgDecimals
          )
        : "Unavailable",
      zeroFuelWeightFormatted: isCalcValid
        ? formatWeightInPreference(
            calculationResult.zeroFuelWeight,
            units.weight,
            effectivePreference,
            weightDecimals
          )
        : "—",
      zeroFuelCgFormatted: isCalcValid
        ? formatCgInPreference(
            calculationResult.zeroFuelCg,
            units.arm,
            effectivePreference,
            cgDecimals
          )
        : "—",
      additionalWeightFormatted: isCalcValid
        ? formatWeightInPreference(
            calculationResult.additionalWeight,
            units.weight,
            effectivePreference,
            weightDecimals
          )
        : "—",
      fuelWeightFormatted: isCalcValid
        ? formatWeightInPreference(
            calculationResult.fuelWeight,
            units.weight,
            effectivePreference,
            weightDecimals
          )
        : "—",
      activeItemCount: items.filter((i) => i.enabled).length,
    },
    evaluationSummary: {
      calculationStatusLabel: mapCalcLabel(evaluationResult.calculationState),
      weightLimitsStatusLabel: mapWeightLimitsLabel(evaluationResult.weightLimitsState),
      cgEnvelopeStatusLabel: mapEnvelopeLabel(evaluationResult.cgEnvelopeState),
      sourceDataStatusLabel: mapSourceLabel(evaluationResult.sourceDataState),
      weightCheckRows,
      reasons: evaluationResult.reasons.map((r) => ({
        severity: r.severity,
        message: r.message,
      })),
    },
    envelopePlot,
    educationalDisclaimers: {
      bannerTitle: isDemo
        ? `${FICTIONAL_DEMO_BADGE_TEXT} — EDUCATIONAL USE ONLY`
        : "EDUCATIONAL USE ONLY — NO AIRWORTHINESS OR DISPATCH CERTIFICATION",
      bannerBody: isDemo
        ? "This report summarizes synthetic demonstration data generated strictly for aviation education. Do not use any values in this document for real-world flight planning or dispatch."
        : "AeroBalance is an educational weight-and-balance simulator. It does not independently certify aircraft source limits or authorize flight operations. Always verify calculations against approved aircraft POH/AFM documentation.",
      footerLine: isDemo
        ? "AeroBalance Educational Report | FICTIONAL DEMO DATA — NOT FOR FLIGHT"
        : "AeroBalance Educational Report | Educational Simulation Only — Verify via Approved POH/AFM",
    },
  };
}
