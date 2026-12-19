import type { SourceReference } from "@/domain/aircraft";

export type ReportSourceSelection =
  { kind: "workbench" } | { kind: "scenario"; scenarioId: string };

export interface ReportLoadingRow {
  id: string;
  label: string;
  categoryLabel: string;
  stationLabel: string;
  armFormatted: string;
  weightFormatted: string;
  momentFormatted: string;
  enabled: boolean;
}

export interface ReportWeightLimitRow {
  label: string;
  actualFormatted: string;
  limitFormatted: string;
  statusLabel: string;
}

export interface ReportEnvelopePlotData {
  available: boolean;
  envelopeName?: string;
  applicableConditions?: string;
  weightUnit: string;
  armUnit: string;
  polygon: Array<{ cg: number; weight: number }>;
  currentPoint?: { cg: number; weight: number; inside: boolean };
  zeroFuelPoint?: { cg: number; weight: number };
  maxTakeoffWeight?: number;
  boundsText: string;
  statusLabel: string;
}

export interface ReportDocumentModel {
  applicationName: string;
  reportTitle: string;
  configurationName: string;
  configurationDescription?: string;
  generatedAtIso: string;
  generatedAtDisplay: string;
  aircraft: {
    id: string;
    name: string;
    variantOrModel: string;
    categoryLabel: string;
    dataRevision: string;
    datumDescription: string;
    isDemo: boolean;
    classificationBadge: string;
    validationStatusLabel: string;
    demoNotice?: string;
    sourceReference?: SourceReference;
  };
  baseline: {
    emptyWeightFormatted: string;
    emptyArmFormatted: string;
    emptyMomentFormatted: string;
    emptyInputModeLabel: string;
  };
  loadingRows: ReportLoadingRow[];
  totals: {
    isCalcValid: boolean;
    totalWeightFormatted: string;
    totalMomentFormatted: string;
    cgFormatted: string;
    zeroFuelWeightFormatted: string;
    zeroFuelCgFormatted: string;
    additionalWeightFormatted: string;
    fuelWeightFormatted: string;
    activeItemCount: number;
  };
  evaluationSummary: {
    calculationStatusLabel: string;
    weightLimitsStatusLabel: string;
    cgEnvelopeStatusLabel: string;
    sourceDataStatusLabel: string;
    weightCheckRows: ReportWeightLimitRow[];
    reasons: Array<{ severity: string; message: string }>;
  };
  envelopePlot: ReportEnvelopePlotData;
  educationalDisclaimers: {
    bannerTitle: string;
    bannerBody: string;
    footerLine: string;
  };
}
