import {
  computeEnvelopePolygonArea,
  type CgEnvelopeDefinition,
  type CgEnvelopeVertex,
  type MeasurementUnits,
} from "@/domain/aircraft";
import { formatCg, formatWeight } from "@/domain/calculations";
import {
  ENVELOPE_EPSILON,
  type CgHorizontalInterval,
  type EnvelopeBoundaryBoundsAtWeight,
  type EnvelopeGeometryValidation,
  type EnvelopePoint,
  type PolygonContainmentResult,
  type SingleEnvelopeCheckResult,
} from "./types";

const MIN_POLYGON_AREA = 1e-6;

export function validateEnvelopePolygon(
  vertices: readonly CgEnvelopeVertex[]
): EnvelopeGeometryValidation {
  if (!Array.isArray(vertices) || vertices.length < 3) {
    return {
      valid: false,
      area: 0,
      minCg: null,
      maxCg: null,
      minWeight: null,
      maxWeight: null,
      reason: "A CG envelope polygon requires at least 3 vertices.",
    };
  }

  for (let i = 0; i < vertices.length; i += 1) {
    const v = vertices[i];
    if (!v || !Number.isFinite(v.cg) || !Number.isFinite(v.weight) || v.weight < 0) {
      return {
        valid: false,
        area: 0,
        minCg: null,
        maxCg: null,
        minWeight: null,
        maxWeight: null,
        reason: `Envelope vertex ${i + 1} has invalid or non-finite coordinates.`,
      };
    }
  }

  const area = computeEnvelopePolygonArea(vertices);
  if (!Number.isFinite(area) || area <= MIN_POLYGON_AREA) {
    return {
      valid: false,
      area: Number.isFinite(area) ? area : 0,
      minCg: null,
      maxCg: null,
      minWeight: null,
      maxWeight: null,
      reason:
        "CG envelope vertices are collinear or form zero area and cannot be evaluated.",
    };
  }

  let minCg = Number.POSITIVE_INFINITY;
  let maxCg = Number.NEGATIVE_INFINITY;
  let minWeight = Number.POSITIVE_INFINITY;
  let maxWeight = Number.NEGATIVE_INFINITY;

  for (const v of vertices) {
    if (v.cg < minCg) minCg = v.cg;
    if (v.cg > maxCg) maxCg = v.cg;
    if (v.weight < minWeight) minWeight = v.weight;
    if (v.weight > maxWeight) maxWeight = v.weight;
  }

  return {
    valid: true,
    area,
    minCg,
    maxCg,
    minWeight,
    maxWeight,
  };
}

/**
 * Checks whether a point lies on segment [a, b] within perpendicular distance epsilon.
 */
export function isPointOnSegment(
  point: EnvelopePoint,
  a: CgEnvelopeVertex,
  b: CgEnvelopeVertex,
  epsilon = ENVELOPE_EPSILON
): boolean {
  const minCg = Math.min(a.cg, b.cg) - epsilon;
  const maxCg = Math.max(a.cg, b.cg) + epsilon;
  const minWeight = Math.min(a.weight, b.weight) - epsilon;
  const maxWeight = Math.max(a.weight, b.weight) + epsilon;

  if (
    point.cg < minCg ||
    point.cg > maxCg ||
    point.weight < minWeight ||
    point.weight > maxWeight
  ) {
    return false;
  }

  const dx = b.cg - a.cg;
  const dy = b.weight - a.weight;
  const length = Math.hypot(dx, dy);

  if (length <= epsilon) {
    return Math.hypot(point.cg - a.cg, point.weight - a.weight) <= epsilon;
  }

  const cross = Math.abs((point.cg - a.cg) * dy - (point.weight - a.weight) * dx);
  return cross / length <= epsilon;
}

/**
 * Determines whether a point (cg, weight) lies inside or on the boundary of a
 * closed polygon using inclusive boundary segment checks plus ray casting.
 */
export function isPointInsidePolygon(
  point: EnvelopePoint,
  vertices: readonly CgEnvelopeVertex[],
  epsilon = ENVELOPE_EPSILON
): PolygonContainmentResult {
  const n = vertices.length;
  if (n < 3) {
    return { inside: false, onBoundary: false };
  }

  for (let i = 0; i < n; i += 1) {
    const a = vertices[i];
    const b = vertices[(i + 1) % n];
    if (a && b && isPointOnSegment(point, a, b, epsilon)) {
      return { inside: true, onBoundary: true };
    }
  }

  let crossings = 0;
  for (let i = 0; i < n; i += 1) {
    const a = vertices[i];
    const b = vertices[(i + 1) % n];
    if (!a || !b) {
      continue;
    }
    const crossesY = a.weight > point.weight !== b.weight > point.weight;
    if (!crossesY) {
      continue;
    }
    const intersectionCg =
      ((b.cg - a.cg) * (point.weight - a.weight)) / (b.weight - a.weight) + a.cg;
    if (point.cg < intersectionCg) {
      crossings += 1;
    }
  }

  return {
    inside: crossings % 2 === 1,
    onBoundary: false,
  };
}

/**
 * Computes valid CG interval(s) along the horizontal line at a given weight,
 * strictly within the polygon's configured weight range (never extrapolating).
 */
export function findEnvelopeCgIntervalsAtWeight(
  vertices: readonly CgEnvelopeVertex[],
  weight: number,
  epsilon = ENVELOPE_EPSILON
): EnvelopeBoundaryBoundsAtWeight {
  const validation = validateEnvelopePolygon(vertices);
  if (
    !validation.valid ||
    validation.minWeight === null ||
    validation.maxWeight === null ||
    !Number.isFinite(weight)
  ) {
    return {
      withinWeightRange: false,
      forwardCg: null,
      aftCg: null,
      intervals: [],
    };
  }

  if (
    weight < validation.minWeight - epsilon ||
    weight > validation.maxWeight + epsilon
  ) {
    return {
      withinWeightRange: false,
      forwardCg: null,
      aftCg: null,
      intervals: [],
    };
  }

  // Clamp tiny boundary epsilon drift into exact [minWeight, maxWeight] so top/bottom horizontal edges slice cleanly.
  const queryWeight = Math.min(
    validation.maxWeight,
    Math.max(validation.minWeight, weight)
  );

  const rawIntervals: CgHorizontalInterval[] = [];
  const crossingCgs: number[] = [];
  const n = vertices.length;

  for (let i = 0; i < n; i += 1) {
    const a = vertices[i];
    const b = vertices[(i + 1) % n];
    if (!a || !b) continue;

    if (
      Math.abs(a.weight - queryWeight) <= epsilon &&
      Math.abs(b.weight - queryWeight) <= epsilon
    ) {
      rawIntervals.push({
        minCg: Math.min(a.cg, b.cg),
        maxCg: Math.max(a.cg, b.cg),
      });
      continue;
    }

    // Half-open rule avoids double-counting shared vertices except at the horizontal extremes handled above.
    const crosses = a.weight > queryWeight !== b.weight > queryWeight;
    if (crosses) {
      const cgAtWeight =
        a.cg + ((b.cg - a.cg) * (queryWeight - a.weight)) / (b.weight - a.weight);
      crossingCgs.push(cgAtWeight);
    }
  }

  crossingCgs.sort((x, y) => x - y);
  for (let i = 0; i + 1 < crossingCgs.length; i += 2) {
    const left = crossingCgs[i];
    const right = crossingCgs[i + 1];
    if (left !== undefined && right !== undefined) {
      rawIntervals.push({ minCg: left, maxCg: right });
    }
  }

  if (rawIntervals.length === 0) {
    // Handle pointed top/bottom vertices at exact extreme weights cleanly
    const exactVertexCgs = vertices
      .filter((v) => Math.abs(v.weight - queryWeight) <= epsilon)
      .map((v) => v.cg);
    if (exactVertexCgs.length > 0) {
      const minV = Math.min(...exactVertexCgs);
      const maxV = Math.max(...exactVertexCgs);
      return {
        withinWeightRange: true,
        forwardCg: minV,
        aftCg: maxV,
        intervals: [{ minCg: minV, maxCg: maxV }],
      };
    }
    return {
      withinWeightRange: true,
      forwardCg: null,
      aftCg: null,
      intervals: [],
    };
  }

  rawIntervals.sort((x, y) => x.minCg - y.minCg);
  const merged: CgHorizontalInterval[] = [];
  for (const interval of rawIntervals) {
    const last = merged[merged.length - 1];
    if (last && interval.minCg <= last.maxCg + epsilon) {
      last.maxCg = Math.max(last.maxCg, interval.maxCg);
    } else {
      merged.push({ ...interval });
    }
  }

  const forwardCg = merged[0]?.minCg ?? null;
  const aftCg = merged[merged.length - 1]?.maxCg ?? null;

  return {
    withinWeightRange: true,
    forwardCg,
    aftCg,
    intervals: merged,
  };
}

export function evaluatePointAgainstEnvelope(
  envelope: CgEnvelopeDefinition,
  point: EnvelopePoint,
  units: MeasurementUnits,
  epsilon = ENVELOPE_EPSILON
): SingleEnvelopeCheckResult {
  const geometry = validateEnvelopePolygon(envelope.vertices);

  if (
    !geometry.valid ||
    geometry.minWeight === null ||
    geometry.maxWeight === null ||
    geometry.minCg === null ||
    geometry.maxCg === null
  ) {
    return {
      envelopeId: envelope.id,
      envelopeName: envelope.name,
      applicableConditions: envelope.applicableConditions,
      status: "unavailable",
      onBoundary: false,
      geometryValid: false,
      minCg: null,
      maxCg: null,
      minWeight: null,
      maxWeight: null,
      boundsAtCurrentWeight: null,
      reasons: [
        geometry.reason ??
          `Envelope "${envelope.name}" is invalid or incomplete and cannot be evaluated.`,
      ],
    };
  }

  if (!Number.isFinite(point.cg) || !Number.isFinite(point.weight)) {
    return {
      envelopeId: envelope.id,
      envelopeName: envelope.name,
      applicableConditions: envelope.applicableConditions,
      status: "unavailable",
      onBoundary: false,
      geometryValid: true,
      minCg: geometry.minCg,
      maxCg: geometry.maxCg,
      minWeight: geometry.minWeight,
      maxWeight: geometry.maxWeight,
      boundsAtCurrentWeight: null,
      reasons: ["Operating CG or weight is not finite."],
    };
  }

  const containment = isPointInsidePolygon(point, envelope.vertices, epsilon);
  const boundsAtCurrentWeight = findEnvelopeCgIntervalsAtWeight(
    envelope.vertices,
    point.weight,
    epsilon
  );

  const reasons: string[] = [];

  if (containment.inside) {
    if (containment.onBoundary) {
      reasons.push(
        `Operating point (${formatWeight(point.weight, units.weight, 1)} at CG ${formatCg(point.cg, units.arm, 2)}) lies directly on the "${envelope.name}" boundary.`
      );
    } else if (
      boundsAtCurrentWeight.forwardCg !== null &&
      boundsAtCurrentWeight.aftCg !== null
    ) {
      const fwdMargin = point.cg - boundsAtCurrentWeight.forwardCg;
      const aftMargin = boundsAtCurrentWeight.aftCg - point.cg;
      reasons.push(
        `Within "${envelope.name}" polygon (${formatCg(fwdMargin, units.arm, 2)} aft of forward limit; ${formatCg(aftMargin, units.arm, 2)} forward of aft limit at ${formatWeight(point.weight, units.weight, 1)}).`
      );
    } else {
      reasons.push(`Operating point lies inside "${envelope.name}".`);
    }

    return {
      envelopeId: envelope.id,
      envelopeName: envelope.name,
      applicableConditions: envelope.applicableConditions,
      status: "inside",
      onBoundary: containment.onBoundary,
      geometryValid: true,
      minCg: geometry.minCg,
      maxCg: geometry.maxCg,
      minWeight: geometry.minWeight,
      maxWeight: geometry.maxWeight,
      boundsAtCurrentWeight,
      reasons,
    };
  }

  // Outside polygon: build explicit diagnostic reasons without extrapolating limits.
  if (point.weight > geometry.maxWeight + epsilon) {
    const excessWeight = point.weight - geometry.maxWeight;
    reasons.push(
      `Total weight (${formatWeight(point.weight, units.weight, 1)}) exceeds "${envelope.name}" upper weight boundary (${formatWeight(geometry.maxWeight, units.weight, 1)}) by ${formatWeight(excessWeight, units.weight, 1)}.`
    );
  } else if (point.weight < geometry.minWeight - epsilon) {
    const deficit = geometry.minWeight - point.weight;
    reasons.push(
      `Total weight (${formatWeight(point.weight, units.weight, 1)}) is ${formatWeight(deficit, units.weight, 1)} below the minimum "${envelope.name}" weight boundary (${formatWeight(geometry.minWeight, units.weight, 1)}); envelope boundaries do not extrapolate below configured vertices.`
    );
  }

  if (
    boundsAtCurrentWeight.withinWeightRange &&
    boundsAtCurrentWeight.forwardCg !== null &&
    boundsAtCurrentWeight.aftCg !== null
  ) {
    if (point.cg < boundsAtCurrentWeight.forwardCg - epsilon) {
      const fwdOut = boundsAtCurrentWeight.forwardCg - point.cg;
      reasons.push(
        `CG (${formatCg(point.cg, units.arm, 2)}) is forward of the forward limit (${formatCg(boundsAtCurrentWeight.forwardCg, units.arm, 2)} at ${formatWeight(point.weight, units.weight, 1)}) by ${formatCg(fwdOut, units.arm, 2)}.`
      );
    } else if (point.cg > boundsAtCurrentWeight.aftCg + epsilon) {
      const aftOut = point.cg - boundsAtCurrentWeight.aftCg;
      reasons.push(
        `CG (${formatCg(point.cg, units.arm, 2)}) is aft of the aft limit (${formatCg(boundsAtCurrentWeight.aftCg, units.arm, 2)} at ${formatWeight(point.weight, units.weight, 1)}) by ${formatCg(aftOut, units.arm, 2)}.`
      );
    } else {
      reasons.push(
        `Operating point (${formatWeight(point.weight, units.weight, 1)} at CG ${formatCg(point.cg, units.arm, 2)}) falls outside the valid interior intervals of "${envelope.name}".`
      );
    }
  } else if (reasons.length === 0) {
    reasons.push(
      `Operating point (${formatWeight(point.weight, units.weight, 1)} at CG ${formatCg(point.cg, units.arm, 2)}) lies outside "${envelope.name}".`
    );
  }

  return {
    envelopeId: envelope.id,
    envelopeName: envelope.name,
    applicableConditions: envelope.applicableConditions,
    status: "outside",
    onBoundary: false,
    geometryValid: true,
    minCg: geometry.minCg,
    maxCg: geometry.maxCg,
    minWeight: geometry.minWeight,
    maxWeight: geometry.maxWeight,
    boundsAtCurrentWeight,
    reasons,
  };
}
