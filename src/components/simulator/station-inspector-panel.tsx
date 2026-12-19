"use client";

import { Plus, Trash2 } from "lucide-react";
import { DecimalInput } from "@/components/common/decimal-input";
import { FieldHelpTooltip } from "@/components/common/field-help-tooltip";
import { StatusIndicator } from "@/components/common/status-indicator";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  STATION_CATEGORY_LABELS,
  type AircraftProfile,
  type LoadingStation,
} from "@/domain/aircraft";
import type { WeightAndBalanceResult } from "@/domain/calculations";
import type { LoadingItem } from "@/domain/loading";
import { useUnitFormatters } from "@/hooks/use-unit-formatters";

interface StationInspectorPanelProps {
  profile: AircraftProfile;
  selectedStation: LoadingStation | undefined;
  items: LoadingItem[];
  calculationResult: WeightAndBalanceResult | null;
  onSelectStation: (stationId: string) => void;
  onAddItemToStation: (station: LoadingStation) => void;
  onUpdateItem: (itemId: string, patch: Partial<Omit<LoadingItem, "id">>) => void;
  onRemoveItem: (itemId: string) => void;
  onToggleItem: (itemId: string, enabled?: boolean) => void;
}

export function StationInspectorPanel({
  profile,
  selectedStation,
  items,
  calculationResult,
  onSelectStation,
  onAddItemToStation,
  onUpdateItem,
  onRemoveItem,
  onToggleItem,
}: StationInspectorPanelProps) {
  const fmt = useUnitFormatters(profile.units);

  if (!selectedStation) {
    return (
      <Card className="border-border bg-card shadow-xs">
        <CardContent className="py-8 text-center text-sm text-muted-foreground">
          Select a station on the 2D aircraft diagram to inspect or adjust its loads.
        </CardContent>
      </Card>
    );
  }

  const stationItems = items.filter((item) => item.stationId === selectedStation.id);
  const stationSubtotal =
    calculationResult?.status === "valid"
      ? calculationResult.stationTotals.find((s) => s.stationId === selectedStation.id)
      : undefined;

  return (
    <Card className="border-border bg-card shadow-xs">
      <CardHeader className="border-b border-border/60">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Label
              htmlFor="inspector-station-select"
              className="text-xs text-muted-foreground"
            >
              Selected Station
            </Label>
            <span className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground tabular-nums">
              Arm {fmt.formatArm(selectedStation.arm)}
              <FieldHelpTooltip glossaryKey="arm" />
            </span>
          </div>
          <Select value={selectedStation.id} onValueChange={onSelectStation}>
            <SelectTrigger id="inspector-station-select" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {profile.stations.map((station) => (
                <SelectItem key={station.id} value={station.id}>
                  {station.name} ({fmt.formatArm(station.arm)})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
          <CardTitle className="text-base font-semibold">
            {selectedStation.name}
          </CardTitle>
          {selectedStation.maxWeight !== undefined ? (
            stationSubtotal?.exceedsMaxWeight ? (
              <StatusIndicator
                variant="danger"
                label={`Over ${fmt.formatWeight(selectedStation.maxWeight)}`}
              />
            ) : (
              <StatusIndicator
                variant="info"
                label={`Limit ${fmt.formatWeight(selectedStation.maxWeight)}`}
              />
            )
          ) : (
            <StatusIndicator variant="neutral" label="No Station Limit" />
          )}
        </div>
        <CardDescription>
          {STATION_CATEGORY_LABELS[selectedStation.category]}
          {selectedStation.notes ? ` · ${selectedStation.notes}` : ""}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4 pt-4">
        {/* Station Live Totals */}
        <div className="grid grid-cols-2 gap-3 rounded-lg border border-border/80 bg-muted/25 p-3">
          <div>
            <span className="block text-[11px] font-medium text-muted-foreground uppercase">
              Station Weight
            </span>
            <span
              data-testid="inspector-station-weight"
              className="font-mono text-base font-semibold text-foreground tabular-nums"
            >
              {stationSubtotal
                ? fmt.formatWeight(stationSubtotal.totalWeight)
                : `— ${fmt.weightUnit}`}
            </span>
          </div>
          <div>
            <span className="block text-[11px] font-medium text-muted-foreground uppercase">
              Station Moment
            </span>
            <span className="font-mono text-base font-semibold text-foreground tabular-nums">
              {stationSubtotal
                ? fmt.formatMoment(stationSubtotal.totalMoment)
                : `— ${fmt.momentUnit}`}
            </span>
          </div>
        </div>

        {/* Assigned Items */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              Assigned Loads ({stationItems.length})
            </h3>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => onAddItemToStation(selectedStation)}
              className="min-h-11 sm:min-h-8"
            >
              <Plus aria-hidden="true" className="size-3.5" />
              Add Load Here
            </Button>
          </div>

          {stationItems.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border bg-muted/25 p-4 text-center text-xs text-muted-foreground">
              No items assigned to {selectedStation.name}. Drag an item onto this
              station or click &ldquo;Add Load Here&rdquo;.
            </div>
          ) : (
            <div className="space-y-3">
              {stationItems.map((item) => {
                const itemResult =
                  calculationResult?.status === "valid"
                    ? calculationResult.items.find((r) => r.id === item.id)
                    : undefined;
                return (
                  <div
                    key={item.id}
                    data-testid={`inspector-item-${item.id}`}
                    className="space-y-2.5 rounded-lg border border-border bg-muted/15 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Checkbox
                          id={`sim-enable-${item.id}`}
                          checked={item.enabled}
                          onCheckedChange={(checked) =>
                            onToggleItem(item.id, Boolean(checked))
                          }
                          aria-label={`Include ${item.label}`}
                        />
                        <Label htmlFor={`sim-label-${item.id}`} className="sr-only">
                          Item label
                        </Label>
                        <Input
                          id={`sim-label-${item.id}`}
                          value={item.label}
                          onChange={(e) =>
                            onUpdateItem(item.id, { label: e.target.value })
                          }
                          className="h-8 bg-card text-xs font-medium"
                        />
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Remove ${item.label}`}
                        onClick={() => onRemoveItem(item.id)}
                        className="size-9 shrink-0 text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 aria-hidden="true" className="size-4" />
                      </Button>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <Label
                          htmlFor={`sim-weight-${item.id}`}
                          className="text-[11px]"
                        >
                          Weight ({fmt.weightUnit})
                        </Label>
                        <DecimalInput
                          id={`sim-weight-${item.id}`}
                          value={fmt.toInputWeight(item.weight)}
                          onValueChange={(val) =>
                            onUpdateItem(item.id, {
                              weight: fmt.fromInputWeight(val) ?? Number.NaN,
                            })
                          }
                          className="h-8 bg-card font-mono text-xs"
                        />
                      </div>

                      <div className="space-y-1">
                        <Label htmlFor={`sim-move-${item.id}`} className="text-[11px]">
                          Move to Station
                        </Label>
                        <Select
                          value={item.stationId ?? ""}
                          onValueChange={(targetStationId) => {
                            onUpdateItem(item.id, {
                              stationId: targetStationId,
                              customArm: undefined,
                            });
                            onSelectStation(targetStationId);
                          }}
                        >
                          <SelectTrigger
                            id={`sim-move-${item.id}`}
                            className="h-8 w-full bg-card text-xs"
                          >
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {profile.stations.map((st) => (
                              <SelectItem key={st.id} value={st.id}>
                                {st.name} ({fmt.formatArm(st.arm)})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                      <span>Moment contribution</span>
                      <span className="font-mono font-medium text-foreground tabular-nums">
                        {!item.enabled
                          ? "Excluded"
                          : itemResult
                            ? fmt.formatMoment(itemResult.moment)
                            : "—"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
