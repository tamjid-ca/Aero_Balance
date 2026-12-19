import { jsPDF } from "jspdf";
import { autoTable, type UserOptions } from "jspdf-autotable";
import type { ReportDocumentModel, ReportEnvelopePlotData } from "./types";

const PAGE_WIDTH = 612;
const PAGE_HEIGHT = 792;
const MARGIN_X = 40;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_X * 2;
const PAGE_BOTTOM_LIMIT = PAGE_HEIGHT - 54;
const CONTINUATION_TOP_Y = 56;

function toPdfSafeText(input: string | undefined): string {
  if (!input) return "";
  return input
    .replaceAll("\u2014", " - ")
    .replaceAll("\u2013", "-")
    .replaceAll("\u00d7", "x")
    .replaceAll("\u00f7", "/")
    .replaceAll("\u2026", "...")
    .replaceAll("\u0394", "Delta")
    .replaceAll("\u00a0", " ")
    .replaceAll(/\s{2,}/g, " ")
    .trim();
}

function ensureVerticalSpace(
  doc: jsPDF,
  currentY: number,
  requiredHeight: number
): number {
  if (currentY + requiredHeight <= PAGE_BOTTOM_LIMIT) {
    return currentY;
  }
  doc.addPage();
  return CONTINUATION_TOP_Y;
}

function runAutoTableAndGetFinalY(doc: jsPDF, options: UserOptions): number {
  let finalY = typeof options.startY === "number" ? options.startY : CONTINUATION_TOP_Y;
  const originalDidDrawPage = options.didDrawPage;

  autoTable(doc, {
    ...options,
    margin: options.margin ?? {
      left: MARGIN_X,
      right: MARGIN_X,
      top: CONTINUATION_TOP_Y,
      bottom: 56,
    },
    didDrawPage: (data) => {
      if (data.cursor) {
        finalY = data.cursor.y;
      }
      if (originalDidDrawPage) {
        originalDidDrawPage(data);
      }
    },
  });

  return finalY;
}

function drawEnvelopeVectorPlot(
  doc: jsPDF,
  plot: ReportEnvelopePlotData,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number
) {
  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(boxX, boxY, boxW, boxH, 4, 4, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(
    toPdfSafeText(plot.envelopeName ?? "CG Envelope Boundary"),
    boxX + 10,
    boxY + 15
  );

  if (!plot.available || plot.polygon.length < 3) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(146, 64, 14);
    const unavailableMsg = doc.splitTextToSize(
      toPdfSafeText(
        "CG envelope boundary visualization is unavailable because no valid polygonal envelope is configured. Compliance cannot be assumed."
      ),
      boxW - 24
    ) as string[];
    doc.text(unavailableMsg, boxX + 12, boxY + 48);
    return;
  }

  const plotLeft = boxX + 36;
  const plotTop = boxY + 26;
  const plotW = boxW - 48;
  const plotH = boxH - 64;

  const cgVals = plot.polygon.map((p) => p.cg);
  const wtVals = plot.polygon.map((p) => p.weight);
  if (plot.currentPoint) {
    cgVals.push(plot.currentPoint.cg);
    wtVals.push(plot.currentPoint.weight);
  }
  if (plot.zeroFuelPoint) {
    cgVals.push(plot.zeroFuelPoint.cg);
    wtVals.push(plot.zeroFuelPoint.weight);
  }
  if (plot.maxTakeoffWeight !== undefined) {
    wtVals.push(plot.maxTakeoffWeight);
  }

  const rawMinCg = Math.min(...cgVals);
  const rawMaxCg = Math.max(...cgVals);
  const cgSpan = Math.max(plot.armUnit === "mm" ? 25 : 2, rawMaxCg - rawMinCg);
  const minCg = rawMinCg - cgSpan * 0.14;
  const maxCg = rawMaxCg + cgSpan * 0.14;

  const rawMinWt = Math.min(...wtVals);
  const rawMaxWt = Math.max(...wtVals);
  const wtSpan = Math.max(plot.weightUnit === "kg" ? 50 : 100, rawMaxWt - rawMinWt);
  const minWt = Math.max(0, rawMinWt - wtSpan * 0.12);
  const maxWt = rawMaxWt + wtSpan * 0.12;

  const toX = (cg: number) => plotLeft + ((cg - minCg) / (maxCg - minCg)) * plotW;
  const toY = (wt: number) =>
    plotTop + plotH - ((wt - minWt) / (maxWt - minWt)) * plotH;

  // Inner chart background + grid
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(203, 213, 225);
  doc.rect(plotLeft, plotTop, plotW, plotH, "FD");

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.setTextColor(71, 85, 105);

  for (let i = 0; i <= 3; i += 1) {
    const ratio = i / 3;
    const gx = plotLeft + ratio * plotW;
    const gy = plotTop + (1 - ratio) * plotH;

    doc.setDrawColor(241, 245, 249);
    doc.line(gx, plotTop, gx, plotTop + plotH);
    doc.line(plotLeft, gy, plotLeft + plotW, gy);

    const cgTick = minCg + ratio * (maxCg - minCg);
    const wtTick = minWt + ratio * (maxWt - minWt);
    const cgTickStr =
      plot.armUnit === "mm" ? Math.round(cgTick).toString() : cgTick.toFixed(1);
    doc.text(cgTickStr, gx, plotTop + plotH + 10, { align: "center" });
    doc.text(Math.round(wtTick).toString(), plotLeft - 4, gy + 2, {
      align: "right",
    });
  }

  // Axis unit labels
  doc.setFontSize(7.5);
  doc.text(
    `CG (${toPdfSafeText(plot.armUnit)})`,
    plotLeft + plotW / 2,
    plotTop + plotH + 20,
    { align: "center" }
  );

  // Envelope Polygon
  doc.setFillColor(224, 242, 254);
  doc.setDrawColor(2, 132, 199);
  doc.setLineWidth(1.2);
  const firstPt = plot.polygon[0]!;
  doc.moveTo(toX(firstPt.cg), toY(firstPt.weight));
  for (let i = 1; i < plot.polygon.length; i += 1) {
    const pt = plot.polygon[i]!;
    doc.lineTo(toX(pt.cg), toY(pt.weight));
  }
  doc.close();
  doc.fillStroke();
  doc.setLineWidth(0.75);

  // MTOW reference line if inside axis bounds
  if (
    plot.maxTakeoffWeight !== undefined &&
    plot.maxTakeoffWeight >= minWt &&
    plot.maxTakeoffWeight <= maxWt
  ) {
    const mtowY = toY(plot.maxTakeoffWeight);
    doc.setDrawColor(217, 119, 6);
    doc.line(plotLeft, mtowY, plotLeft + plotW, mtowY);
    doc.setTextColor(180, 83, 9);
    doc.setFontSize(7);
    doc.text(
      `MTOW ${Math.round(plot.maxTakeoffWeight)} ${toPdfSafeText(plot.weightUnit)}`,
      plotLeft + plotW - 3,
      mtowY - 3,
      { align: "right" }
    );
  }

  // Zero-Fuel CG marker (hollow slate circle)
  if (plot.zeroFuelPoint) {
    const zx = toX(plot.zeroFuelPoint.cg);
    const zy = toY(plot.zeroFuelPoint.weight);
    doc.setDrawColor(51, 65, 85);
    doc.setFillColor(255, 255, 255);
    doc.circle(zx, zy, 3, "FD");
  }

  // Current Operating Point (emerald inside / rose outside)
  if (plot.currentPoint) {
    const cx = toX(plot.currentPoint.cg);
    const cy = toY(plot.currentPoint.weight);
    if (plot.currentPoint.inside) {
      doc.setFillColor(5, 150, 105);
      doc.setDrawColor(255, 255, 255);
    } else {
      doc.setFillColor(190, 18, 60);
      doc.setDrawColor(255, 255, 255);
    }
    doc.circle(cx, cy, 4, "FD");
  }

  // Legend footer inside plot box
  doc.setFontSize(7);
  doc.setTextColor(51, 65, 85);
  doc.text(
    "Legend: Solid dot = Operating CG | Hollow dot = Zero-Fuel CG | Shaded = Envelope",
    boxX + 10,
    boxY + boxH - 8
  );
}

/**
 * Generates an executive, multi-page educational PDF Weight & Balance report.
 * Every numeric output and validation label originates directly from the passed ReportDocumentModel.
 */
export function generateWeightBalancePdf(model: ReportDocumentModel): jsPDF {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "pt",
    format: "letter",
  });

  // 1. Page 1 Header Banner
  doc.setFillColor(11, 25, 48);
  doc.rect(0, 0, PAGE_WIDTH, 72, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("AeroBalance", MARGIN_X, 29);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(186, 230, 253);
  doc.text(toPdfSafeText(model.reportTitle), MARGIN_X, 45);
  doc.text(toPdfSafeText(`Generated: ${model.generatedAtDisplay}`), MARGIN_X, 59);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(255, 255, 255);
  doc.text(toPdfSafeText(model.configurationName), PAGE_WIDTH - MARGIN_X, 31, {
    align: "right",
  });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(226, 232, 240);
  doc.text(
    toPdfSafeText(model.aircraft.classificationBadge),
    PAGE_WIDTH - MARGIN_X,
    47,
    { align: "right" }
  );

  let y = 84;

  // 2. Prominent Educational / Demo Notice Banner
  const noticeLines = doc.splitTextToSize(
    toPdfSafeText(model.educationalDisclaimers.bannerBody),
    CONTENT_WIDTH - 24
  ) as string[];
  const noticeHeight = 24 + noticeLines.length * 10.5;

  if (model.aircraft.isDemo) {
    doc.setFillColor(236, 254, 255);
    doc.setDrawColor(6, 182, 212);
  } else {
    doc.setFillColor(255, 251, 235);
    doc.setDrawColor(217, 119, 6);
  }
  doc.roundedRect(MARGIN_X, y, CONTENT_WIDTH, noticeHeight, 4, 4, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text(
    toPdfSafeText(model.educationalDisclaimers.bannerTitle),
    MARGIN_X + 12,
    y + 15
  );
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);
  doc.text(noticeLines, MARGIN_X + 12, y + 27);

  y += noticeHeight + 12;

  // 3. Aircraft Profile & Source / Baseline Box
  const datumLines = doc.splitTextToSize(
    toPdfSafeText(`Datum: ${model.aircraft.datumDescription}`),
    CONTENT_WIDTH / 2 - 20
  ) as string[];
  const sourceText = model.aircraft.sourceReference
    ? `Source: ${model.aircraft.sourceReference.documentTitle} (${model.aircraft.sourceReference.issuingAuthority}, ${model.aircraft.sourceReference.revisionOrDate}, ${model.aircraft.sourceReference.pageOrSection})`
    : model.aircraft.isDemo
      ? "Source: Fictional synthetic educational profile (no real-world POH data)."
      : "Source Reference: Not supplied.";
  const sourceLines = doc.splitTextToSize(
    toPdfSafeText(sourceText),
    CONTENT_WIDTH / 2 - 20
  ) as string[];

  const profileBoxHeight = Math.max(
    84,
    54 + Math.max(datumLines.length, sourceLines.length) * 11
  );

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(MARGIN_X, y, CONTENT_WIDTH, profileBoxHeight, 4, 4, "FD");

  const leftColX = MARGIN_X + 12;
  const rightColX = MARGIN_X + CONTENT_WIDTH / 2 + 6;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(toPdfSafeText(model.aircraft.name), leftColX, y + 16);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text(
    toPdfSafeText(
      `${model.aircraft.variantOrModel} | ${model.aircraft.categoryLabel} | Rev: ${model.aircraft.dataRevision}`
    ),
    leftColX,
    y + 29
  );
  doc.text(datumLines, leftColX, y + 43);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text("Empty Aircraft Baseline & Traceability", rightColX, y + 16);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);
  doc.text(
    toPdfSafeText(
      `BEW: ${model.baseline.emptyWeightFormatted} | Empty Arm: ${model.baseline.emptyArmFormatted} | Moment: ${model.baseline.emptyMomentFormatted}`
    ),
    rightColX,
    y + 29
  );
  doc.text(sourceLines, rightColX, y + 43);

  y += profileBoxHeight + 12;

  // 4. Key Calculated Telemetry Boxes
  const kpiCards = [
    {
      label: "TOTAL LOADED WEIGHT",
      value: model.totals.totalWeightFormatted,
    },
    {
      label: "TOTAL MOMENT",
      value: model.totals.totalMomentFormatted,
    },
    {
      label: "CALCULATED CG",
      value: model.totals.cgFormatted,
    },
    {
      label: "ZERO-FUEL WEIGHT / CG",
      value: `${model.totals.zeroFuelWeightFormatted} @ ${model.totals.zeroFuelCgFormatted}`,
    },
  ];
  const cardGap = 8;
  const cardW = (CONTENT_WIDTH - cardGap * 3) / 4;

  kpiCards.forEach((card, idx) => {
    const cx = MARGIN_X + idx * (cardW + cardGap);
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(186, 230, 253);
    doc.roundedRect(cx, y, cardW, 44, 4, 4, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.5);
    doc.setTextColor(100, 116, 139);
    doc.text(card.label, cx + 8, y + 14);
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(toPdfSafeText(card.value), cx + 8, y + 32, {
      maxWidth: cardW - 16,
    });
  });

  y += 58;

  // 5. Loading Item Details & Moments Table
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text("Loading Item Breakdown & Moments", MARGIN_X, y);
  y += 6;

  y = runAutoTableAndGetFinalY(doc, {
    startY: y,
    theme: "striped",
    showHead: "everyPage",
    head: [["Item", "Category", "Station", "Arm", "Weight", "Moment", "Status"]],
    body:
      model.loadingRows.length > 0
        ? model.loadingRows.map((row) => [
            toPdfSafeText(row.label),
            toPdfSafeText(row.categoryLabel),
            toPdfSafeText(row.stationLabel),
            toPdfSafeText(row.armFormatted),
            toPdfSafeText(row.weightFormatted),
            toPdfSafeText(row.momentFormatted),
            row.enabled ? "Included" : "Excluded",
          ])
        : [
            [
              "No additional loading items configured",
              "-",
              "-",
              "-",
              "-",
              "-",
              "Empty Baseline",
            ],
          ],
    foot: [
      [
        "TOTAL LOADED",
        `${model.totals.activeItemCount} active`,
        "-",
        toPdfSafeText(model.totals.cgFormatted),
        toPdfSafeText(model.totals.totalWeightFormatted),
        toPdfSafeText(model.totals.totalMomentFormatted),
        toPdfSafeText(model.evaluationSummary.calculationStatusLabel),
      ],
    ],
    showFoot: "lastPage",
    headStyles: {
      fillColor: [11, 25, 48],
      textColor: [255, 255, 255],
      fontSize: 8,
    },
    bodyStyles: {
      fontSize: 8,
      textColor: [30, 41, 59],
    },
    footStyles: {
      fillColor: [226, 232, 240],
      textColor: [15, 23, 42],
      fontStyle: "bold",
      fontSize: 8,
    },
    columnStyles: {
      3: { halign: "right" },
      4: { halign: "right" },
      5: { halign: "right" },
    },
  });

  y += 18;

  // 6. CG Envelope Plot & Separated Validation States
  y = ensureVerticalSpace(doc, y, 224);

  const plotBoxW = 264;
  const evalBoxW = CONTENT_WIDTH - plotBoxW - 12;
  const sectionH = 212;

  drawEnvelopeVectorPlot(doc, model.envelopePlot, MARGIN_X, y, plotBoxW, sectionH);

  const evalX = MARGIN_X + plotBoxW + 12;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(evalX, y, evalBoxW, sectionH, 4, 4, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text("Independent Validation Breakdown", evalX + 10, y + 16);

  const states = [
    ["1. Calculation Engine:", model.evaluationSummary.calculationStatusLabel],
    ["2. Weight Limits:", model.evaluationSummary.weightLimitsStatusLabel],
    ["3. CG Envelope:", model.evaluationSummary.cgEnvelopeStatusLabel],
    ["4. Source Classification:", model.evaluationSummary.sourceDataStatusLabel],
    ["Envelope Bounds:", model.envelopePlot.boundsText],
  ];

  let evalY = y + 32;
  states.forEach(([k, v]) => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text(toPdfSafeText(k), evalX + 10, evalY);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(15, 23, 42);
    const wrapped = doc.splitTextToSize(toPdfSafeText(v), evalBoxW - 22) as string[];
    doc.text(wrapped, evalX + 10, evalY + 9.5);
    evalY += 9.5 + wrapped.length * 9 + 4;
  });

  y += sectionH + 14;

  // 7. Configured Weight Limits & Diagnostic Findings Table
  y = ensureVerticalSpace(doc, y, 120);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text("Weight Limits & Diagnostic Reasons", MARGIN_X, y);
  y += 6;

  y = runAutoTableAndGetFinalY(doc, {
    startY: y,
    theme: "grid",
    showHead: "everyPage",
    head: [["Weight Check", "Actual Weight", "Configured Limit", "Result"]],
    body: model.evaluationSummary.weightCheckRows.map((row) => [
      toPdfSafeText(row.label),
      toPdfSafeText(row.actualFormatted),
      toPdfSafeText(row.limitFormatted),
      toPdfSafeText(row.statusLabel),
    ]),
    headStyles: {
      fillColor: [30, 58, 95],
      textColor: [255, 255, 255],
      fontSize: 8,
    },
    bodyStyles: {
      fontSize: 8,
    },
    columnStyles: {
      1: { halign: "right" },
      2: { halign: "right" },
    },
  });

  y += 12;

  if (model.evaluationSummary.reasons.length > 0) {
    y = ensureVerticalSpace(doc, y, 60);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text("Evaluation Findings:", MARGIN_X, y);
    y += 12;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(51, 65, 85);

    for (const reason of model.evaluationSummary.reasons) {
      const lineText = toPdfSafeText(
        `[${reason.severity.toUpperCase()}] ${reason.message}`
      );
      const wrapped = doc.splitTextToSize(lineText, CONTENT_WIDTH - 12) as string[];
      y = ensureVerticalSpace(doc, y, wrapped.length * 10 + 4);
      doc.text(wrapped, MARGIN_X + 6, y);
      y += wrapped.length * 10 + 3;
    }
  }

  // 8. Stamp Running Header (pages 2+) and Educational Safety Footer on ALL Pages
  const totalPages = doc.getNumberOfPages();
  for (let page = 1; page <= totalPages; page += 1) {
    doc.setPage(page);

    if (page > 1) {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(71, 85, 105);
      doc.text(
        toPdfSafeText(
          `AeroBalance | ${model.aircraft.name} | ${model.configurationName}`
        ),
        MARGIN_X,
        30
      );
      doc.setDrawColor(203, 213, 225);
      doc.line(MARGIN_X, 36, PAGE_WIDTH - MARGIN_X, 36);
    }

    doc.setDrawColor(203, 213, 225);
    doc.line(MARGIN_X, PAGE_HEIGHT - 38, PAGE_WIDTH - MARGIN_X, PAGE_HEIGHT - 38);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      toPdfSafeText(model.educationalDisclaimers.footerLine),
      MARGIN_X,
      PAGE_HEIGHT - 24
    );
    doc.text(`Page ${page} of ${totalPages}`, PAGE_WIDTH - MARGIN_X, PAGE_HEIGHT - 24, {
      align: "right",
    });
  }

  return doc;
}

export function exportReportPdfBytes(model: ReportDocumentModel): Uint8Array {
  const doc = generateWeightBalancePdf(model);
  return new Uint8Array(doc.output("arraybuffer"));
}

export function buildReportFilename(model: ReportDocumentModel): string {
  const safeSlug = model.configurationName
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, "-")
    .replaceAll(/^-|-$/g, "");
  const datePart = model.generatedAtIso.slice(0, 10);
  return `aerobalance-${safeSlug || "report"}-${datePart}.pdf`;
}

export function downloadReportPdf(
  model: ReportDocumentModel,
  filename?: string
): string {
  const targetName = filename ?? buildReportFilename(model);
  const doc = generateWeightBalancePdf(model);
  const bytes = new Uint8Array(doc.output("arraybuffer"));

  if (typeof window === "undefined") {
    return targetName;
  }

  let objectUrl: string | null = null;
  try {
    const blob = new Blob([bytes], { type: "application/pdf" });
    if (typeof URL.createObjectURL === "function") {
      objectUrl = URL.createObjectURL(blob);
    }
  } catch {
    objectUrl = null;
  }

  const link = document.createElement("a");
  link.href = objectUrl ?? doc.output("datauristring", { filename: targetName });
  link.download = targetName;
  document.body.appendChild(link);
  link.click();
  link.remove();

  if (objectUrl && typeof URL.revokeObjectURL === "function") {
    URL.revokeObjectURL(objectUrl);
  }

  return targetName;
}
