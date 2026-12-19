"use client";

import * as React from "react";
import { GripVertical, MoveRight } from "lucide-react";
import type { AircraftProfile, StationCategory } from "@/domain/aircraft";
import type { WeightAndBalanceResult } from "@/domain/calculations";
import type { LoadingEvaluationResult } from "@/domain/envelope";
import type { LoadingItem } from "@/domain/loading";
import { useUnitFormatters } from "@/hooks/use-unit-formatters";
import { cn } from "@/lib/utils";
import {
  FUSELAGE_CENTER_Y,
  SVG_VIEWBOX_HEIGHT,
  SVG_VIEWBOX_WIDTH,
  buildSimulatorProjection,
} from "./layout-geometry";

export type DragPayload =
  | { kind: "existing-item"; itemId: string }
  | { kind: "new-template"; category: StationCategory; label: string; weight: number };

const DRAG_MIME_TYPE = "application/x-aerobalance-load";

interface AircraftDiagram2DProps {
  profile: AircraftProfile;
  items: LoadingItem[];
  calculationResult: WeightAndBalanceResult | null;
  evaluationResult: LoadingEvaluationResult | null;
  selectedStationId: string | null;
  onSelectStation: (stationId: string) => void;
  onMoveItemToStation: (itemId: string, stationId: string) => void;
  onDropNewItemOnStation: (
    template: { category: StationCategory; label: string; weight: number },
    stationId: string
  ) => void;
}

function truncateLabel(text: string, max = 16): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1)}…`;
}

function encodeDragPayload(event: React.DragEvent<HTMLElement>, payload: DragPayload) {
  const serialized = JSON.stringify(payload);
  event.dataTransfer.setData(DRAG_MIME_TYPE, serialized);
  event.dataTransfer.setData("text/plain", serialized);
  event.dataTransfer.effectAllowed = "move";
}

function decodeDragPayload(event: React.DragEvent<Element>): DragPayload | null {
  const raw =
    event.dataTransfer.getData(DRAG_MIME_TYPE) ||
    event.dataTransfer.getData("text/plain");
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as DragPayload;
    if (parsed.kind === "existing-item" && typeof parsed.itemId === "string") {
      return parsed;
    }
    if (
      parsed.kind === "new-template" &&
      typeof parsed.category === "string" &&
      typeof parsed.label === "string" &&
      typeof parsed.weight === "number"
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function AircraftDiagram2D({
  profile,
  items,
  calculationResult,
  evaluationResult,
  selectedStationId,
  onSelectStation,
  onMoveItemToStation,
  onDropNewItemOnStation,
}: AircraftDiagram2DProps) {
  const fmt = useUnitFormatters(profile.units);
  const [dragOverStationId, setDragOverStationId] = React.useState<string | null>(null);
  const [quickDropWeight, setQuickDropWeight] = React.useState<number>(50);

  const isCalcValid = calculationResult?.status === "valid";
  const projection = React.useMemo(
    () =>
      buildSimulatorProjection({
        profile,
        stationTotals: isCalcValid ? (calculationResult?.stationTotals ?? []) : [],
        emptyArm: isCalcValid ? (calculationResult?.emptyArm ?? null) : null,
        currentCg: isCalcValid ? (calculationResult?.cg ?? null) : null,
        evaluation: evaluationResult,
      }),
    [profile, isCalcValid, calculationResult, evaluationResult]
  );

  const itemsByStation = React.useMemo(() => {
    const map = new Map<string, LoadingItem[]>();
    for (const item of items) {
      if (item.stationId !== null) {
        const list = map.get(item.stationId) ?? [];
        list.push(item);
        map.set(item.stationId, list);
      }
    }
    return map;
  }, [items]);

  const cgState = evaluationResult?.cgEnvelopeState ?? "unavailable";
  const cgColor =
    cgState === "inside_envelope"
      ? "#059669"
      : cgState === "outside_envelope"
        ? "#be123c"
        : "#d97706";

  const handleDropOnStation = (
    event: React.DragEvent<SVGGElement>,
    stationId: string
  ) => {
    event.preventDefault();
    setDragOverStationId(null);
    const payload = decodeDragPayload(event);
    if (!payload) return;

    if (payload.kind === "existing-item") {
      onMoveItemToStation(payload.itemId, stationId);
      onSelectStation(stationId);
    } else if (payload.kind === "new-template") {
      onDropNewItemOnStation(
        {
          category: payload.category,
          label: payload.label,
          weight: payload.weight,
        },
        stationId
      );
      onSelectStation(stationId);
    }
  };

  // Wing longitudinal span anchored around wing-tank stations (or 38%..56% fuselage fallback)
  const firstWingBox = projection.stationBoxes.find((b) => b.isWingTank);
  const wingCenterX = firstWingBox ? firstWingBox.x + firstWingBox.width / 2 : 430;
  const wingLeftX = Math.max(240, wingCenterX - 85);
  const wingRightX = Math.min(620, wingCenterX + 85);

  const quickPalette: Array<{ category: StationCategory; label: string }> = [
    { category: "seat", label: "Passenger" },
    { category: "baggage", label: "Baggage" },
    { category: "cargo", label: "Cargo" },
    { category: "fuel", label: "Fuel" },
  ];

  return (
    <div className="space-y-4">
      {/* Draggable Payload Palette & Existing Item Chips */}
      <div className="space-y-3 rounded-lg border border-border bg-muted/25 p-3.5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-0.5">
            <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              Drag &amp; Drop Loads Onto Aircraft Stations
            </p>
            <p className="text-xs text-muted-foreground">
              Drag existing items below between stations, or drag a new payload token.
              Click any station on the aircraft to inspect or move via keyboard/touch.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label
              htmlFor="sim-quick-drop-weight"
              className="text-xs whitespace-nowrap text-muted-foreground"
            >
              New Token Wt ({fmt.weightUnit}):
            </label>
            <input
              id="sim-quick-drop-weight"
              type="number"
              min={0}
              step="10"
              value={quickDropWeight}
              onChange={(e) => {
                const val = Number(e.target.value);
                setQuickDropWeight(Number.isFinite(val) && val >= 0 ? val : 0);
              }}
              className="h-8 w-20 rounded-md border border-input bg-card px-2 font-mono text-xs tabular-nums"
            />
          </div>
        </div>

        {/* New Payload Tokens */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-medium text-muted-foreground">
            Add Token:
          </span>
          {quickPalette.map((token) => (
            <div
              key={token.category}
              draggable
              onDragStart={(e) =>
                encodeDragPayload(e, {
                  kind: "new-template",
                  category: token.category,
                  label: `${token.label} Drop`,
                  weight: fmt.fromInputWeight(quickDropWeight) ?? quickDropWeight,
                })
              }
              className="inline-flex cursor-grab items-center gap-1.5 rounded-full border border-sky-300 bg-sky-50 px-3 py-1 text-xs font-medium text-sky-950 shadow-2xs active:cursor-grabbing"
              title={`Drag onto any aircraft station to add ${quickDropWeight} ${fmt.weightUnit}`}
            >
              <GripVertical aria-hidden="true" className="size-3 text-sky-700" />
              <span>
                + {token.label} ({quickDropWeight} {fmt.weightUnit})
              </span>
            </div>
          ))}
        </div>

        {/* Active Station-Assigned Item Chips */}
        {items.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2 border-t border-border/60 pt-2.5">
            <span className="text-[11px] font-medium text-muted-foreground">
              Move Active Items:
            </span>
            {items.map((item) => {
              const station = profile.stations.find((s) => s.id === item.stationId);
              return (
                <button
                  key={item.id}
                  type="button"
                  draggable
                  onDragStart={(e) =>
                    encodeDragPayload(e, { kind: "existing-item", itemId: item.id })
                  }
                  onClick={() => {
                    if (item.stationId) onSelectStation(item.stationId);
                  }}
                  className={cn(
                    "inline-flex cursor-grab items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs transition-colors active:cursor-grabbing",
                    item.enabled
                      ? "border-border bg-card text-foreground hover:border-sky-400"
                      : "border-dashed border-border bg-muted/50 text-muted-foreground line-through",
                    selectedStationId === item.stationId && "ring-1 ring-sky-500/60"
                  )}
                >
                  <GripVertical
                    aria-hidden="true"
                    className="size-3 text-muted-foreground"
                  />
                  <span className="font-medium">{item.label}</span>
                  <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                    {Number.isFinite(item.weight) ? fmt.formatWeight(item.weight) : "—"}
                  </span>
                  {station ? (
                    <span className="inline-flex items-center gap-0.5 text-[10px] text-sky-800">
                      <MoveRight aria-hidden="true" className="size-2.5" />
                      {fmt.formatArm(station.arm, {
                        decimals: fmt.armUnit === "mm" ? 0 : 0,
                      })}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        ) : null}
      </div>

      {/* 2D Top-View Aircraft SVG Canvas */}
      <div className="overflow-hidden rounded-xl border border-border bg-[#0b1930] p-2 shadow-xs sm:p-4">
        <svg
          viewBox={`0 0 ${SVG_VIEWBOX_WIDTH} ${SVG_VIEWBOX_HEIGHT}`}
          className="h-auto w-full select-none"
          role="region"
          aria-label={`2D interactive aircraft loading diagram for ${profile.name}`}
        >
          <defs>
            <pattern
              id="aero-grid"
              width="32"
              height="32"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 32 0 L 0 0 0 32"
                fill="none"
                stroke="rgba(148, 163, 184, 0.1)"
                strokeWidth="1"
              />
            </pattern>
          </defs>

          {/* Blueprint Grid */}
          <rect
            x="0"
            y="0"
            width={SVG_VIEWBOX_WIDTH}
            height={SVG_VIEWBOX_HEIGHT}
            fill="url(#aero-grid)"
            rx="8"
          />

          {/* Top Direction Cue */}
          <text
            x="24"
            y="26"
            fill="#94a3b8"
            fontSize="11"
            fontWeight="600"
            letterSpacing="0.08em"
          >
            NOSE (FORWARD)
          </text>
          <text
            x={SVG_VIEWBOX_WIDTH - 24}
            y="26"
            textAnchor="end"
            fill="#94a3b8"
            fontSize="11"
            fontWeight="600"
            letterSpacing="0.08em"
          >
            TAIL (AFT)
          </text>

          {/* Wings (Top & Bottom / Left & Right) */}
          <path
            d={`M ${wingLeftX} 125 L ${wingLeftX + 26} 24 L ${wingRightX - 18} 24 L ${wingRightX} 125 Z`}
            fill="#132a4f"
            stroke="#38bdf8"
            strokeOpacity="0.45"
            strokeWidth="1.5"
          />
          <path
            d={`M ${wingLeftX} ${FUSELAGE_CENTER_Y + 70} L ${wingLeftX + 26} ${FUSELAGE_CENTER_Y + 165} L ${wingRightX - 18} ${FUSELAGE_CENTER_Y + 165} L ${wingRightX} ${FUSELAGE_CENTER_Y + 70} Z`}
            fill="#132a4f"
            stroke="#38bdf8"
            strokeOpacity="0.45"
            strokeWidth="1.5"
          />

          {/* Horizontal Tail Stabilizer */}
          <path
            d={`M 712 ${FUSELAGE_CENTER_Y - 18} L 748 ${FUSELAGE_CENTER_Y - 82} L 802 ${FUSELAGE_CENTER_Y - 82} L 792 ${FUSELAGE_CENTER_Y - 14} Z`}
            fill="#132a4f"
            stroke="#38bdf8"
            strokeOpacity="0.45"
            strokeWidth="1.5"
          />
          <path
            d={`M 712 ${FUSELAGE_CENTER_Y + 18} L 748 ${FUSELAGE_CENTER_Y + 82} L 802 ${FUSELAGE_CENTER_Y + 82} L 792 ${FUSELAGE_CENTER_Y + 14} Z`}
            fill="#132a4f"
            stroke="#38bdf8"
            strokeOpacity="0.45"
            strokeWidth="1.5"
          />

          {/* Fuselage & Nose Cone */}
          <path
            d={`M 36 ${FUSELAGE_CENTER_Y}
               C 55 ${FUSELAGE_CENTER_Y - 46}, 105 ${FUSELAGE_CENTER_Y - 72}, 185 ${FUSELAGE_CENTER_Y - 74}
               L 595 ${FUSELAGE_CENTER_Y - 72}
               C 675 ${FUSELAGE_CENTER_Y - 70}, 755 ${FUSELAGE_CENTER_Y - 34}, 825 ${FUSELAGE_CENTER_Y - 10}
               L 838 ${FUSELAGE_CENTER_Y}
               L 825 ${FUSELAGE_CENTER_Y + 10}
               C 755 ${FUSELAGE_CENTER_Y + 34}, 675 ${FUSELAGE_CENTER_Y + 70}, 595 ${FUSELAGE_CENTER_Y + 72}
               L 185 ${FUSELAGE_CENTER_Y + 74}
               C 105 ${FUSELAGE_CENTER_Y + 72}, 55 ${FUSELAGE_CENTER_Y + 46}, 36 ${FUSELAGE_CENTER_Y} Z`}
            fill="#0f2342"
            stroke="#7dd3fc"
            strokeOpacity="0.7"
            strokeWidth="2"
          />

          {/* Propeller Spinner Accent */}
          <line
            x1="30"
            y1={FUSELAGE_CENTER_Y - 40}
            x2="30"
            y2={FUSELAGE_CENTER_Y + 40}
            stroke="#38bdf8"
            strokeOpacity="0.65"
            strokeWidth="3"
            strokeLinecap="round"
          />

          {/* Allowable CG Envelope Span Highlight along Centerline */}
          {projection.cgBand ? (
            <g>
              <rect
                x={Math.min(projection.cgBand.forwardX, projection.cgBand.aftX)}
                y={FUSELAGE_CENTER_Y - 6}
                width={Math.max(
                  4,
                  Math.abs(projection.cgBand.aftX - projection.cgBand.forwardX)
                )}
                height="12"
                rx="6"
                fill="rgba(16, 185, 129, 0.25)"
                stroke="#34d399"
                strokeWidth="1.2"
              />
            </g>
          ) : null}

          {/* Reference Datum Line */}
          <g>
            <line
              x1={projection.datumX}
              y1={36}
              x2={projection.datumX}
              y2={364}
              stroke="#38bdf8"
              strokeDasharray="5 4"
              strokeWidth="1.5"
              strokeOpacity="0.8"
            />
            <rect
              x={projection.datumX - 42}
              y={366}
              width="84"
              height="20"
              rx="4"
              fill="#0c2d52"
              stroke="#38bdf8"
              strokeWidth="1"
            />
            <text
              x={projection.datumX}
              y={380}
              textAnchor="middle"
              fill="#bae6fd"
              fontSize="10"
              fontWeight="600"
            >
              DATUM 0 {profile.units.arm}
            </text>
          </g>

          {/* Interactive Station Zones */}
          {projection.stationBoxes.map((box) => {
            const isSelected = selectedStationId === box.station.id;
            const isDragTarget = dragOverStationId === box.station.id;
            const stationItems = itemsByStation.get(box.station.id) ?? [];
            const activeItemCount = stationItems.filter((i) => i.enabled).length;

            const borderStroke = isDragTarget
              ? "#22d3ee"
              : box.exceedsMaxWeight
                ? "#fb7185"
                : isSelected
                  ? "#38bdf8"
                  : "rgba(148, 163, 184, 0.55)";

            const fillColor = isDragTarget
              ? "rgba(6, 182, 212, 0.34)"
              : box.exceedsMaxWeight
                ? "rgba(225, 29, 72, 0.22)"
                : isSelected
                  ? "rgba(14, 165, 233, 0.25)"
                  : box.subtotalWeight > 0
                    ? "rgba(30, 64, 114, 0.72)"
                    : "rgba(15, 35, 66, 0.85)";

            const renderBox = (
              yPos: number,
              keySuffix: string,
              labelOverride?: string
            ) => (
              <g
                key={`${box.station.id}-${keySuffix}`}
                role="button"
                tabIndex={0}
                aria-label={`${box.station.name} at arm ${fmt.formatArm(box.station.arm)}, current load ${fmt.formatWeight(box.subtotalWeight)}`}
                aria-pressed={isSelected}
                data-testid={`sim-station-${box.station.id}${keySuffix === "mirror" ? "-mirror" : ""}`}
                onClick={() => onSelectStation(box.station.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectStation(box.station.id);
                  }
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = "move";
                  if (dragOverStationId !== box.station.id) {
                    setDragOverStationId(box.station.id);
                  }
                }}
                onDragLeave={() => {
                  if (dragOverStationId === box.station.id) {
                    setDragOverStationId(null);
                  }
                }}
                onDrop={(e) => handleDropOnStation(e, box.station.id)}
                className="cursor-pointer focus:outline-none"
              >
                <rect
                  x={box.x}
                  y={yPos}
                  width={box.width}
                  height={box.height}
                  rx="8"
                  fill={fillColor}
                  stroke={borderStroke}
                  strokeWidth={isSelected || isDragTarget ? 2.5 : 1.5}
                  strokeDasharray={isDragTarget ? "4 2" : undefined}
                />
                <text
                  x={box.x + box.width / 2}
                  y={yPos + 17}
                  textAnchor="middle"
                  fill="#f8fafc"
                  fontSize="10.5"
                  fontWeight="600"
                >
                  {truncateLabel(labelOverride ?? box.station.name, 14)}
                </text>
                <text
                  x={box.x + box.width / 2}
                  y={yPos + 32}
                  textAnchor="middle"
                  fill="#bae6fd"
                  fontSize="9.5"
                  fontFamily="monospace"
                >
                  Arm{" "}
                  {fmt.formatArm(box.station.arm, {
                    decimals: fmt.armUnit === "mm" ? 0 : 1,
                  })}
                </text>
                <text
                  x={box.x + box.width / 2}
                  y={yPos + 49}
                  textAnchor="middle"
                  fill={box.exceedsMaxWeight ? "#fecdd3" : "#e2e8f0"}
                  fontSize="11"
                  fontWeight="700"
                  fontFamily="monospace"
                >
                  {fmt.formatWeight(box.subtotalWeight, { decimals: 0 })}
                  {box.station.maxWeight !== undefined
                    ? ` / ${fmt.formatWeight(box.station.maxWeight, { includeUnit: false, decimals: 0 })}`
                    : ""}
                </text>
                {activeItemCount > 0 ? (
                  <g>
                    <circle
                      cx={box.x + box.width - 10}
                      cy={yPos + 10}
                      r="8"
                      fill="#0284c7"
                    />
                    <text
                      x={box.x + box.width - 10}
                      y={yPos + 13.5}
                      textAnchor="middle"
                      fill="#ffffff"
                      fontSize="9"
                      fontWeight="700"
                    >
                      {activeItemCount}
                    </text>
                  </g>
                ) : null}
              </g>
            );

            // Wing fuel stations render on Upper Wing AND a synced Right-Wing mirror tank
            if (box.isWingTank && box.y < FUSELAGE_CENTER_Y) {
              return (
                <React.Fragment key={box.station.id}>
                  {renderBox(box.y, "left", `${box.station.name} (L/R)`)}
                  {renderBox(
                    FUSELAGE_CENTER_Y + 95,
                    "mirror",
                    `${box.station.name} (R)`
                  )}
                </React.Fragment>
              );
            }

            return renderBox(box.y, "main");
          })}

          {/* Longitudinal Scale Ruler at Bottom */}
          <line
            x1="120"
            y1="398"
            x2="760"
            y2="398"
            stroke="rgba(148, 163, 184, 0.35)"
            strokeWidth="1.5"
          />

          {/* Empty CG Subtle Tick */}
          {projection.emptyCgX !== null ? (
            <g>
              <line
                x1={projection.emptyCgX}
                y1={FUSELAGE_CENTER_Y - 12}
                x2={projection.emptyCgX}
                y2={FUSELAGE_CENTER_Y + 12}
                stroke="#94a3b8"
                strokeWidth="2"
              />
              <text
                x={projection.emptyCgX}
                y={FUSELAGE_CENTER_Y - 16}
                textAnchor="middle"
                fill="#cbd5e1"
                fontSize="9"
              >
                BEW
              </text>
            </g>
          ) : null}

          {/* Live Loaded CG Marker */}
          {projection.currentCgX !== null && calculationResult?.cg !== null ? (
            <g data-testid="sim-cg-marker">
              <line
                x1={projection.currentCgX}
                y1={FUSELAGE_CENTER_Y - 22}
                x2={projection.currentCgX}
                y2={358}
                stroke={cgColor}
                strokeWidth="2"
                strokeDasharray="3 3"
              />
              {cgState === "inside_envelope" ? (
                <circle
                  cx={projection.currentCgX}
                  cy={FUSELAGE_CENTER_Y}
                  r="10"
                  fill={cgColor}
                  stroke="#ffffff"
                  strokeWidth="2.5"
                />
              ) : (
                <polygon
                  points={`${projection.currentCgX},${FUSELAGE_CENTER_Y - 11} ${projection.currentCgX + 11},${FUSELAGE_CENTER_Y} ${projection.currentCgX},${FUSELAGE_CENTER_Y + 11} ${projection.currentCgX - 11},${FUSELAGE_CENTER_Y}`}
                  fill={cgColor}
                  stroke="#ffffff"
                  strokeWidth="2"
                />
              )}
              <circle
                cx={projection.currentCgX}
                cy={FUSELAGE_CENTER_Y}
                r="3"
                fill="#ffffff"
              />
              <rect
                x={projection.currentCgX - 52}
                y={336}
                width="104"
                height="22"
                rx="5"
                fill={cgColor}
                stroke="#ffffff"
                strokeWidth="1.2"
              />
              <text
                x={projection.currentCgX}
                y={351}
                textAnchor="middle"
                fill="#ffffff"
                fontSize="10.5"
                fontWeight="700"
                fontFamily="monospace"
              >
                CG {fmt.formatCg(calculationResult?.cg)}
              </text>
            </g>
          ) : null}
        </svg>

        {/* Legend Footer Inside Blueprint */}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-700/70 pt-2.5 text-xs text-slate-300">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="inline-block h-0.5 w-4 border-t-2 border-dashed border-sky-400"
              />
              Datum (0 {fmt.armUnit})
            </span>
            {projection.cgBand ? (
              <span className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="inline-block h-2.5 w-4 rounded-sm border border-emerald-400 bg-emerald-500/30"
                />
                Allowable CG Band ({fmt.formatCg(projection.cgBand.forwardCg)}–
                {fmt.formatCg(projection.cgBand.aftCg)})
              </span>
            ) : null}
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className={cn(
                  "inline-block size-3 border border-white",
                  cgState === "inside_envelope"
                    ? "rounded-full bg-emerald-600"
                    : cgState === "outside_envelope"
                      ? "rotate-45 bg-rose-700"
                      : "rounded-xs bg-amber-600"
                )}
              />
              Active CG Marker
            </span>
          </div>
          <span className="text-[11px] text-slate-400">
            Positions scale proportionally from profile station arms
          </span>
        </div>
      </div>
    </div>
  );
}
