"use client";

import * as React from "react";
import { AlertTriangle, Crosshair } from "lucide-react";
import Link from "next/link";
import {
  CartesianGrid,
  Polygon,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  type CurveProps,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { AircraftProfile, CgEnvelopeDefinition } from "@/domain/aircraft";
import type { WeightAndBalanceResult } from "@/domain/calculations";
import type { LoadingEvaluationResult } from "@/domain/envelope";
import { useUnitFormatters } from "@/hooks/use-unit-formatters";
import { cn } from "@/lib/utils";

const emptySubscribe = () => () => {};

function useIsClient(): boolean {
  return React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

interface ChartPoint {
  cg: number;
  weight: number;
  pointLabel: string;
}

interface CgEnvelopeChartProps {
  profile: AircraftProfile;
  envelope: CgEnvelopeDefinition | undefined;
  calculationResult: WeightAndBalanceResult | null;
  evaluationResult: LoadingEvaluationResult | null;
  showZeroFuelPoint?: boolean;
  compact?: boolean;
}

function renderEnvelopePolygonLine(props: CurveProps): React.ReactElement<SVGElement> {
  const validPoints = (props.points ?? []).filter(
    (point): point is { x: number; y: number } =>
      point.x !== null &&
      point.y !== null &&
      Number.isFinite(point.x) &&
      Number.isFinite(point.y)
  );

  if (validPoints.length < 3) {
    return <g />;
  }

  return (
    <Polygon
      points={validPoints}
      fill="rgba(2, 132, 199, 0.14)"
      stroke="#0284c7"
      strokeWidth={2.5}
    />
  );
}

function renderVertexDot(rawProps: unknown): React.ReactElement<SVGElement> {
  const props = rawProps as { cx?: number; cy?: number };
  if (props.cx === undefined || props.cy === undefined) {
    return <g />;
  }
  return (
    <circle
      cx={props.cx}
      cy={props.cy}
      r={3.5}
      fill="#0284c7"
      stroke="#ffffff"
      strokeWidth={1.5}
    />
  );
}

function renderOperatingInsideShape(rawProps: unknown): React.ReactElement<SVGElement> {
  const props = rawProps as { cx?: number; cy?: number };
  if (props.cx === undefined || props.cy === undefined) {
    return <g />;
  }
  const { cx, cy } = props;

  return (
    <g>
      <circle cx={cx} cy={cy} r={8} fill="#059669" stroke="#ffffff" strokeWidth={2.5} />
      <circle cx={cx} cy={cy} r={2.5} fill="#ffffff" />
    </g>
  );
}

function renderOperatingOutsideShape(
  rawProps: unknown
): React.ReactElement<SVGElement> {
  const props = rawProps as { cx?: number; cy?: number };
  if (props.cx === undefined || props.cy === undefined) {
    return <g />;
  }
  const { cx, cy } = props;
  const diamondPoints = `${cx},${cy - 9} ${cx + 9},${cy} ${cx},${cy + 9} ${cx - 9},${cy}`;

  return (
    <g>
      <polygon points={diamondPoints} fill="#be123c" stroke="#ffffff" strokeWidth={2} />
      <circle cx={cx} cy={cy} r={2.5} fill="#ffffff" />
    </g>
  );
}

function renderZeroFuelShape(rawProps: unknown): React.ReactElement<SVGElement> {
  const props = rawProps as { cx?: number; cy?: number };
  if (props.cx === undefined || props.cy === undefined) {
    return <g />;
  }
  return (
    <circle
      cx={props.cx}
      cy={props.cy}
      r={5.5}
      fill="#ffffff"
      stroke="#0f294a"
      strokeWidth={2.5}
    />
  );
}

export function CgEnvelopeChart({
  profile,
  envelope,
  calculationResult,
  evaluationResult,
  showZeroFuelPoint = true,
  compact = false,
}: CgEnvelopeChartProps) {
  const isClient = useIsClient();
  const fmt = useUnitFormatters(profile.units);
  const primaryCheck = evaluationResult?.primaryEnvelopeResult;
  const sourceIncomplete =
    evaluationResult?.sourceDataState === "incomplete_source_data";

  if (!envelope || !primaryCheck?.geometryValid || sourceIncomplete) {
    return (
      <div
        className={cn(
          "flex flex-col items-center justify-center rounded-lg border border-dashed border-amber-300 bg-amber-50/60 p-6 text-center",
          compact ? "min-h-60" : "min-h-80"
        )}
      >
        <AlertTriangle aria-hidden="true" className="size-8 text-amber-700" />
        <p className="mt-3 text-sm font-semibold text-amber-950">
          CG Envelope Unavailable — Cannot Plot Boundaries
        </p>
        <p className="mt-1 max-w-md text-xs leading-relaxed text-amber-900">
          {sourceIncomplete
            ? "This user profile is marked as incomplete source data. Supply traceable POH/AFM documentation metadata before plotting or evaluating limits."
            : (primaryCheck?.reasons[0] ??
              "No valid CG envelope polygon (3+ non-collinear vertices) is configured for this aircraft profile.")}
        </p>
        <Button
          asChild
          variant="outline"
          size="sm"
          className="mt-4 min-h-11 bg-card sm:min-h-9"
        >
          <Link href="/aircraft">Configure Envelope in Profiles</Link>
        </Button>
      </div>
    );
  }

  const envelopeData: ChartPoint[] = envelope.vertices.map((vertex, idx) => ({
    cg: fmt.convertArmToDisplay(vertex.cg) ?? vertex.cg,
    weight: fmt.convertWeightToDisplay(vertex.weight) ?? vertex.weight,
    pointLabel: `${envelope.name} Vertex ${idx + 1}`,
  }));

  const hasValidPoint =
    calculationResult?.status === "valid" &&
    calculationResult.cg !== null &&
    calculationResult.totalWeight !== null;

  const operatingData: ChartPoint[] = hasValidPoint
    ? [
        {
          cg:
            fmt.convertArmToDisplay(calculationResult.cg) ??
            (calculationResult.cg as number),
          weight:
            fmt.convertWeightToDisplay(calculationResult.totalWeight) ??
            (calculationResult.totalWeight as number),
          pointLabel: "Current Loaded Operating Point",
        },
      ]
    : [];

  const hasZeroFuelPoint =
    showZeroFuelPoint &&
    calculationResult?.status === "valid" &&
    calculationResult.zeroFuelCg !== null &&
    calculationResult.zeroFuelWeight !== null &&
    (calculationResult.fuelWeight ?? 0) > 0;

  const zeroFuelData: ChartPoint[] = hasZeroFuelPoint
    ? [
        {
          cg:
            fmt.convertArmToDisplay(calculationResult.zeroFuelCg) ??
            (calculationResult.zeroFuelCg as number),
          weight:
            fmt.convertWeightToDisplay(calculationResult.zeroFuelWeight) ??
            (calculationResult.zeroFuelWeight as number),
          pointLabel: "Zero-Fuel Condition",
        },
      ]
    : [];

  const maxTakeoff = profile.weightLimits.maxTakeoffWeight;
  const maxTakeoffDisplay =
    maxTakeoff !== undefined ? fmt.convertWeightToDisplay(maxTakeoff) : null;

  const allCgs = [
    ...envelopeData.map((p) => p.cg),
    ...operatingData.map((p) => p.cg),
    ...zeroFuelData.map((p) => p.cg),
  ];
  const allWeights = [
    ...envelopeData.map((p) => p.weight),
    ...operatingData.map((p) => p.weight),
    ...zeroFuelData.map((p) => p.weight),
    ...(maxTakeoffDisplay !== null ? [maxTakeoffDisplay] : []),
  ];

  const minCg = Math.min(...allCgs);
  const maxCg = Math.max(...allCgs);
  const cgSpan = Math.max(fmt.armUnit === "mm" ? 25 : 1, maxCg - minCg);
  const cgPad = Math.max(fmt.armUnit === "mm" ? 25 : 1, cgSpan * 0.14);

  const minWeight = Math.min(...allWeights);
  const maxWeight = Math.max(...allWeights);
  const wtSpan = Math.max(fmt.weightUnit === "kg" ? 50 : 100, maxWeight - minWeight);
  const wtPad = Math.max(fmt.weightUnit === "kg" ? 25 : 50, wtSpan * 0.12);

  const xDomain: [number, number] = [
    Math.floor((minCg - cgPad) * 10) / 10,
    Math.ceil((maxCg + cgPad) * 10) / 10,
  ];
  const yDomain: [number, number] = [
    Math.max(0, Math.floor((minWeight - wtPad) / 10) * 10),
    Math.ceil((maxWeight + wtPad) / 10) * 10,
  ];

  const isInsideEnvelope = evaluationResult?.cgEnvelopeState === "inside_envelope";

  return (
    <div className="space-y-3">
      <div
        className={cn("w-full", compact ? "h-64 sm:h-72" : "h-80 sm:h-96")}
        role="img"
        aria-label={`CG envelope plot for ${envelope.name}`}
      >
        {isClient ? (
          <ResponsiveContainer
            width="100%"
            height="100%"
            minWidth={0}
            initialDimension={{ width: 600, height: compact ? 260 : 340 }}
          >
            <ScatterChart margin={{ top: 16, right: 20, bottom: 20, left: 14 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#dce4ef" />
              <XAxis
                type="number"
                dataKey="cg"
                name="CG"
                domain={xDomain}
                tickCount={6}
                tick={{ fontSize: 11, fill: "#4c5f7a" }}
                tickFormatter={(val: number) =>
                  fmt.armUnit === "mm"
                    ? `${Math.round(Number(val))}`
                    : `${Number(val).toFixed(1)}`
                }
                label={{
                  value: `Center of Gravity (${fmt.armUnit} from datum)`,
                  position: "insideBottom",
                  offset: -10,
                  style: { fontSize: 11, fill: "#334155", fontWeight: 500 },
                }}
              />
              <YAxis
                type="number"
                dataKey="weight"
                name="Weight"
                domain={yDomain}
                tickCount={6}
                width={58}
                tick={{ fontSize: 11, fill: "#4c5f7a" }}
                tickFormatter={(val: number) => `${Math.round(Number(val))}`}
                label={{
                  value: `Weight (${fmt.weightUnit})`,
                  angle: -90,
                  position: "insideLeft",
                  offset: 0,
                  style: { fontSize: 11, fill: "#334155", fontWeight: 500 },
                }}
              />
              <Tooltip
                cursor={{ strokeDasharray: "3 3", stroke: "#94a3b8" }}
                content={({ active, payload }) => {
                  if (!active || !payload || payload.length === 0) {
                    return null;
                  }
                  const point = payload[0]?.payload as ChartPoint | undefined;
                  if (!point) return null;
                  return (
                    <div className="rounded-lg border border-border bg-card px-3 py-2 text-xs shadow-md">
                      <p className="font-semibold text-foreground">
                        {point.pointLabel}
                      </p>
                      <p className="mt-1 font-mono text-muted-foreground tabular-nums">
                        CG: {Number(point.cg).toFixed(fmt.cgDecimals)} {fmt.armUnit}
                      </p>
                      <p className="font-mono text-muted-foreground tabular-nums">
                        Weight: {Number(point.weight).toFixed(fmt.weightDecimals)}{" "}
                        {fmt.weightUnit}
                      </p>
                    </div>
                  );
                }}
              />

              {maxTakeoffDisplay !== null ? (
                <ReferenceLine
                  y={maxTakeoffDisplay}
                  stroke="#d97706"
                  strokeDasharray="6 4"
                  strokeWidth={1.5}
                  label={{
                    value: `MTOW ${fmt.formatWeight(maxTakeoff, { decimals: 0 })}`,
                    position: "insideTopRight",
                    fill: "#b45309",
                    fontSize: 11,
                    fontWeight: 600,
                  }}
                />
              ) : null}

              <Scatter
                name={envelope.name}
                data={envelopeData}
                fill="#0284c7"
                line={renderEnvelopePolygonLine}
                shape={renderVertexDot}
                isAnimationActive={false}
              />

              {zeroFuelData.length > 0 ? (
                <Scatter
                  name="Zero-Fuel Point"
                  data={zeroFuelData}
                  fill="#0f294a"
                  shape={renderZeroFuelShape}
                  isAnimationActive={false}
                />
              ) : null}

              {operatingData.length > 0 ? (
                <Scatter
                  name="Current Operating Point"
                  data={operatingData}
                  fill={isInsideEnvelope ? "#059669" : "#be123c"}
                  shape={
                    isInsideEnvelope
                      ? renderOperatingInsideShape
                      : renderOperatingOutsideShape
                  }
                  isAnimationActive={false}
                />
              ) : null}
            </ScatterChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex h-full w-full flex-col justify-between rounded-lg border border-border/60 bg-muted/20 p-4">
            <div className="flex items-center justify-between">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-4 w-20" />
            </div>
            <Skeleton className="my-3 h-4/5 w-full rounded-md" />
            <div className="flex justify-between">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-3 w-24" />
            </div>
          </div>
        )}
      </div>

      {/* Explicit Accessible Chart Legend */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-lg border border-border/70 bg-muted/25 px-3 py-2 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="inline-block size-3 rounded-xs border-2 border-sky-600 bg-sky-500/20"
          />
          <span>{envelope.name} Polygon</span>
        </span>
        {operatingData.length > 0 ? (
          <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
            {isInsideEnvelope ? (
              <span
                aria-hidden="true"
                className="inline-block size-3 rounded-full border-2 border-white bg-emerald-600 ring-1 ring-emerald-700"
              />
            ) : (
              <span
                aria-hidden="true"
                className="inline-block size-2.5 rotate-45 border border-white bg-rose-700 ring-1 ring-rose-800"
              />
            )}
            <span>
              Current Point: {isInsideEnvelope ? "Inside Envelope" : "Outside Envelope"}
            </span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5">
            <Crosshair aria-hidden="true" className="size-3.5" />
            <span>Operating Point Not Computed</span>
          </span>
        )}
        {hasZeroFuelPoint ? (
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="inline-block size-3 rounded-full border-2 border-slate-900 bg-white"
            />
            <span>Zero-Fuel Condition</span>
          </span>
        ) : null}
        {maxTakeoff !== undefined ? (
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="inline-block w-4 border-t-2 border-dashed border-amber-600"
            />
            <span>Max Takeoff Limit</span>
          </span>
        ) : null}
      </div>
    </div>
  );
}
