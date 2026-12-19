import type { AircraftProfile, LoadingStation } from "@/domain/aircraft";
import type { StationSubtotalResult } from "@/domain/calculations";
import type { LoadingEvaluationResult } from "@/domain/envelope";

export const SVG_VIEWBOX_WIDTH = 880;
export const SVG_VIEWBOX_HEIGHT = 420;
export const FUSELAGE_CENTER_Y = 195;

const AXIS_START_X = 140;
const AXIS_END_X = 735;

export interface ProjectedStationBox {
  station: LoadingStation;
  x: number;
  y: number;
  width: number;
  height: number;
  isWingTank: boolean;
  subtotalWeight: number;
  exceedsMaxWeight: boolean;
}

export interface ProjectedCgBand {
  forwardX: number;
  aftX: number;
  forwardCg: number;
  aftCg: number;
}

export interface SimulatorDiagramProjection {
  minArm: number;
  maxArm: number;
  datumX: number;
  emptyCgX: number | null;
  currentCgX: number | null;
  cgBand: ProjectedCgBand | null;
  stationBoxes: ProjectedStationBox[];
  projectArm: (arm: number) => number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function buildSimulatorProjection(params: {
  profile: AircraftProfile;
  stationTotals: readonly StationSubtotalResult[];
  emptyArm: number | null;
  currentCg: number | null;
  evaluation: LoadingEvaluationResult | null;
}): SimulatorDiagramProjection {
  const { profile, stationTotals, emptyArm, currentCg, evaluation } = params;

  const subtotalMap = new Map(stationTotals.map((s) => [s.stationId, s]));
  const bounds = evaluation?.primaryEnvelopeResult?.boundsAtCurrentWeight;
  const primaryEnv = evaluation?.primaryEnvelopeResult;

  const sampleArms: number[] = [0];
  for (const s of profile.stations) {
    sampleArms.push(s.arm);
  }
  if (emptyArm !== null && Number.isFinite(emptyArm)) {
    sampleArms.push(emptyArm);
  }
  if (currentCg !== null && Number.isFinite(currentCg)) {
    sampleArms.push(currentCg);
  }
  if (primaryEnv?.minCg !== null && primaryEnv?.minCg !== undefined) {
    sampleArms.push(primaryEnv.minCg);
  }
  if (primaryEnv?.maxCg !== null && primaryEnv?.maxCg !== undefined) {
    sampleArms.push(primaryEnv.maxCg);
  }

  const rawMin = Math.min(...sampleArms);
  const rawMax = Math.max(...sampleArms);
  const rawSpan = Math.max(20, rawMax - rawMin);
  const pad = Math.max(8, rawSpan * 0.1);

  const minArm = rawMin - pad;
  const maxArm = rawMax + pad;
  const span = maxArm - minArm;

  const projectArm = (arm: number): number => {
    const ratio = (arm - minArm) / span;
    return AXIS_START_X + clamp(ratio, 0, 1) * (AXIS_END_X - AXIS_START_X);
  };

  // Separate wing-mounted fuel stations from fuselage stations and prevent overlap if arms match
  const wingStations = profile.stations.filter(
    (s) => s.category === "fuel" || s.layoutSlot === "wing-tanks"
  );
  const fuselageStations = profile.stations.filter(
    (s) => s.category !== "fuel" && s.layoutSlot !== "wing-tanks"
  );

  const stationBoxes: ProjectedStationBox[] = [];

  // Cluster horizontally nearby fuselage stations so colocated bays never overlap.
  const boxWidth = 94;
  const standardHeight = 64;
  const horizontalMargin = 6;
  const sortedFuselage = [...fuselageStations].sort((a, b) => a.arm - b.arm);
  const clusters: Array<Array<{ station: LoadingStation; x: number }>> = [];

  for (const station of sortedFuselage) {
    const xCenter = projectArm(station.arm);
    const x = clamp(
      xCenter - boxWidth / 2,
      AXIS_START_X - 42,
      AXIS_END_X - boxWidth + 42
    );
    const currentCluster = clusters[clusters.length - 1];
    if (
      currentCluster &&
      currentCluster.some(
        (existing) => Math.abs(existing.x - x) < boxWidth + horizontalMargin
      )
    ) {
      currentCluster.push({ station, x });
    } else {
      clusters.push([{ station, x }]);
    }
  }

  for (const cluster of clusters) {
    const count = cluster.length;
    const height =
      count <= 2
        ? standardHeight
        : Math.max(44, Math.floor((144 - (count - 1) * 6) / count));
    const verticalGap = count === 2 ? 8 : 6;
    const totalStackHeight = count * height + (count - 1) * verticalGap;
    const startY =
      count === 1
        ? FUSELAGE_CENTER_Y - height / 2
        : FUSELAGE_CENTER_Y - totalStackHeight / 2;

    cluster.forEach(({ station, x }, index) => {
      const yTop = startY + index * (height + verticalGap);
      const subtotal = subtotalMap.get(station.id);

      stationBoxes.push({
        station,
        x,
        y: yTop,
        width: boxWidth,
        height,
        isWingTank: false,
        subtotalWeight: subtotal?.totalWeight ?? 0,
        exceedsMaxWeight: subtotal?.exceedsMaxWeight ?? false,
      });
    });
  }

  // Place wing-tank stations symmetrically above/below fuselage centerline (or staggered if >1 fuel station)
  wingStations.forEach((station, idx) => {
    const xCenter = projectArm(station.arm);
    const width = 112;
    const height = 56;
    const yTop = idx % 2 === 0 ? 44 : FUSELAGE_CENTER_Y + 95;
    const subtotal = subtotalMap.get(station.id);

    stationBoxes.push({
      station,
      x: clamp(xCenter - width / 2, AXIS_START_X - 30, AXIS_END_X - width + 30),
      y: yTop,
      width,
      height,
      isWingTank: true,
      subtotalWeight: subtotal?.totalWeight ?? 0,
      exceedsMaxWeight: subtotal?.exceedsMaxWeight ?? false,
    });
  });

  const cgBand: ProjectedCgBand | null =
    bounds?.withinWeightRange && bounds.forwardCg !== null && bounds.aftCg !== null
      ? {
          forwardCg: bounds.forwardCg,
          aftCg: bounds.aftCg,
          forwardX: projectArm(bounds.forwardCg),
          aftX: projectArm(bounds.aftCg),
        }
      : null;

  return {
    minArm,
    maxArm,
    datumX: projectArm(0),
    emptyCgX:
      emptyArm !== null && Number.isFinite(emptyArm) ? projectArm(emptyArm) : null,
    currentCgX:
      currentCg !== null && Number.isFinite(currentCg) ? projectArm(currentCg) : null,
    cgBand,
    stationBoxes,
    projectArm,
  };
}
