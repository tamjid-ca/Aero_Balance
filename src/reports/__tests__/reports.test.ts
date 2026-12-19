import { describe, expect, it } from "vitest";
import {
  createBlankUserProfileTemplate,
  createDemoAircraftProfile,
  type AircraftProfile,
} from "@/domain/aircraft";
import { calculateWeightAndBalance } from "@/domain/calculations";
import { evaluateWeightAndBalance } from "@/domain/envelope";
import type { LoadingItem } from "@/domain/loading";
import { createDemoScenarioPresets } from "@/domain/scenarios";
import {
  buildReportDocumentModel,
  buildReportFilename,
  exportReportPdfBytes,
  generateWeightBalancePdf,
} from "../index";

describe("Weight & Balance report model and PDF generation", () => {
  it("builds a consistent ReportDocumentModel directly from calculation and evaluation outputs", () => {
    const profile = createDemoAircraftProfile();
    const [balancedScenario] = createDemoScenarioPresets(profile);
    expect(balancedScenario).toBeDefined();
    if (!balancedScenario) return;

    const calc = calculateWeightAndBalance(profile, balancedScenario.items);
    expect(calc.status).toBe("valid");
    const evaluation = evaluateWeightAndBalance(profile, calc, {
      selectedEnvelopeId: balancedScenario.selectedEnvelopeId,
    });

    const fixedDate = new Date("2026-12-18T14:30:00.000Z");
    const model = buildReportDocumentModel({
      profile,
      configurationName: balancedScenario.name,
      configurationDescription: balancedScenario.description,
      items: balancedScenario.items,
      calculationResult: calc,
      evaluationResult: evaluation,
      selectedEnvelopeId: balancedScenario.selectedEnvelopeId,
      weightDecimals: 1,
      cgDecimals: 2,
      generatedAt: fixedDate,
    });

    expect(model.aircraft.isDemo).toBe(true);
    expect(model.aircraft.classificationBadge).toContain("FICTIONAL DEMO DATA");
    expect(model.generatedAtDisplay).toBe("2026-12-18 14:30:00 UTC");
    expect(model.totals.totalWeightFormatted).toBe("2,130.0 lb");
    expect(model.totals.totalMomentFormatted).toBe("86,340 lb-in");
    expect(model.totals.cgFormatted).toBe("40.54 in");
    expect(model.evaluationSummary.weightLimitsStatusLabel).toBe(
      "Within Configured Limits"
    );
    expect(model.evaluationSummary.cgEnvelopeStatusLabel).toBe(
      "Inside Configured Envelope"
    );
    expect(model.envelopePlot.available).toBe(true);
    expect(model.envelopePlot.polygon).toHaveLength(5);
    expect(model.educationalDisclaimers.bannerBody).toMatch(
      /NOT FOR FLIGHT|synthetic/i
    );

    const filename = buildReportFilename(model);
    expect(filename).toBe(
      "aerobalance-dual-training-balanced-fictional-demo-2026-12-18.pdf"
    );
  });

  it("preserves user SourceReference metadata and reports missing envelopes honestly without fabricating limits", () => {
    const userProfile: AircraftProfile = {
      ...createBlankUserProfileTemplate("user-verified-1"),
      name: "User Trainer (No Envelope)",
      variantOrModel: "UT-150",
      dataRevision: "Rev 4",
      datumDescription: "Nose firewall datum",
      emptyWeight: 1150,
      emptyInputMode: "arm",
      emptyArm: 34,
      weightLimits: {},
      sourceReference: {
        documentTitle: "Pilot Operating Handbook Section 6",
        issuingAuthority: "Sample Aero Manufacturing",
        revisionOrDate: "Rev 4 (2024)",
        pageOrSection: "Section 6-4",
        aircraftModelVariant: "UT-150",
        applicabilityNotes: "Applicable to S/N 101-199",
      },
    };
    const items: LoadingItem[] = [
      {
        id: "u-1",
        label: "Solo Student",
        category: "seat",
        stationId: "front-seats",
        weight: 165,
        weightUnit: "lb",
        armUnit: "in",
        enabled: true,
      },
    ];

    const calc = calculateWeightAndBalance(userProfile, items);
    const evaluation = evaluateWeightAndBalance(userProfile, calc);
    const model = buildReportDocumentModel({
      profile: userProfile,
      configurationName: "Solo Student Run",
      items,
      calculationResult: calc,
      evaluationResult: evaluation,
      weightDecimals: 2,
      cgDecimals: 3,
      generatedAt: new Date("2026-12-18T10:00:00.000Z"),
    });

    expect(model.aircraft.isDemo).toBe(false);
    expect(model.aircraft.sourceReference?.documentTitle).toBe(
      "Pilot Operating Handbook Section 6"
    );
    expect(model.totals.totalWeightFormatted).toBe("1,315.00 lb");
    expect(model.envelopePlot.available).toBe(false);
    expect(model.evaluationSummary.cgEnvelopeStatusLabel).toContain("Unavailable");
    expect(model.educationalDisclaimers.bannerTitle).toContain(
      "NO AIRWORTHINESS OR DISPATCH CERTIFICATION"
    );

    const bytes = exportReportPdfBytes(model);
    const pdfText = new TextDecoder().decode(bytes);
    expect(pdfText.startsWith("%PDF-1.")).toBe(true);
    expect(pdfText).toContain("Pilot Operating Handbook Section 6");
    expect(pdfText).toContain("1,315.00 lb");
  });

  it("generates valid multi-page PDF documents when loading lists overflow a single page", () => {
    const profile = createDemoAircraftProfile();
    const manyItems: LoadingItem[] = Array.from({ length: 32 }, (_, idx) => ({
      id: `multi-${idx + 1}`,
      label: `Training Equipment Parcel #${idx + 1}`,
      category: "cargo",
      stationId: idx % 2 === 0 ? "front-seats" : "rear-seats",
      weight: 10,
      weightUnit: "lb",
      armUnit: "in",
      enabled: true,
    }));

    const calc = calculateWeightAndBalance(profile, manyItems);
    const evaluation = evaluateWeightAndBalance(profile, calc, {
      selectedEnvelopeId: profile.cgEnvelopes[0]?.id,
    });
    const model = buildReportDocumentModel({
      profile,
      configurationName: "Long Manifest Multi-Page Check",
      items: manyItems,
      calculationResult: calc,
      evaluationResult: evaluation,
      selectedEnvelopeId: profile.cgEnvelopes[0]?.id,
      generatedAt: new Date("2026-12-18T15:00:00.000Z"),
    });

    const doc = generateWeightBalancePdf(model);
    const pageCount = doc.getNumberOfPages();
    expect(pageCount).toBeGreaterThanOrEqual(2);

    const bytes = new Uint8Array(doc.output("arraybuffer"));
    const decoded = new TextDecoder().decode(bytes);
    expect(decoded.startsWith("%PDF-1.")).toBe(true);
    expect(decoded.trimEnd().endsWith("%%EOF")).toBe(true);
    expect(decoded).toContain("AeroBalance");
    expect(decoded).toContain("FICTIONAL DEMO DATA");
    expect(decoded).toContain("Page 1 of");
    expect(decoded).toContain(`Page ${pageCount} of ${pageCount}`);
  });

  it("formats reports and plots in Metric (kg / mm / kg-mm) with custom study date and global precision", () => {
    const profile = createDemoAircraftProfile();
    const [balancedScenario] = createDemoScenarioPresets(profile);
    if (!balancedScenario) return;

    const calc = calculateWeightAndBalance(profile, balancedScenario.items);
    const evaluation = evaluateWeightAndBalance(profile, calc, {
      selectedEnvelopeId: balancedScenario.selectedEnvelopeId,
    });

    const metricModel = buildReportDocumentModel({
      profile,
      configurationName: balancedScenario.name,
      items: balancedScenario.items,
      calculationResult: calc,
      evaluationResult: evaluation,
      selectedEnvelopeId: balancedScenario.selectedEnvelopeId,
      unitSystem: "metric_kg_mm",
      weightDecimals: 2,
      cgDecimals: 1,
      studyDate: "2026-12-18",
      generatedAt: new Date("2026-12-18T14:30:00.000Z"),
    });

    expect(metricModel.generatedAtDisplay).toContain("Study Date: 2026-12-18");
    expect(metricModel.totals.totalWeightFormatted).toBe("966.15 kg");
    // Exact full-precision CG (86,340 / 2,130 = 40.535211... in) * 25.4 = 1,029.594... mm
    expect(metricModel.totals.cgFormatted).toBe("1,029.6 mm");
    expect(metricModel.totals.totalMomentFormatted).toMatch(/kg-mm$/);
    expect(metricModel.envelopePlot.weightUnit).toBe("kg");
    expect(metricModel.envelopePlot.armUnit).toBe("mm");

    const bytes = exportReportPdfBytes(metricModel);
    const pdfText = new TextDecoder().decode(bytes);
    expect(pdfText).toContain("966.15 kg");
    expect(pdfText).toContain("1,029.6 mm");
  });
});
