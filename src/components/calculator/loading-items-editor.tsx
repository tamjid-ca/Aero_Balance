"use client";

import * as React from "react";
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
  type StationCategory,
} from "@/domain/aircraft";
import type { WeightAndBalanceResult } from "@/domain/calculations";
import type { LoadingItem } from "@/domain/loading";
import { useUnitFormatters } from "@/hooks/use-unit-formatters";

interface LoadingItemsEditorProps {
  profile: AircraftProfile;
  items: LoadingItem[];
  result: WeightAndBalanceResult | null;
  onAddItem: (item: Omit<LoadingItem, "id">) => void;
  onUpdateItem: (itemId: string, patch: Partial<Omit<LoadingItem, "id">>) => void;
  onRemoveItem: (itemId: string) => void;
  onToggleItem: (itemId: string, enabled?: boolean) => void;
}

const CUSTOM_STATION_VALUE = "__custom__";

export function LoadingItemsEditor({
  profile,
  items,
  result,
  onAddItem,
  onUpdateItem,
  onRemoveItem,
  onToggleItem,
}: LoadingItemsEditorProps) {
  const fmt = useUnitFormatters(profile.units);
  const defaultStation = profile.stations[0];
  const [newCategory, setNewCategory] = React.useState<StationCategory>("seat");
  const [newStationId, setNewStationId] = React.useState<string>(
    defaultStation?.id ?? CUSTOM_STATION_VALUE
  );

  const stationById = React.useMemo(
    () => new Map(profile.stations.map((s) => [s.id, s])),
    [profile.stations]
  );

  const resolvedNewStationId =
    newStationId === CUSTOM_STATION_VALUE || stationById.has(newStationId)
      ? newStationId
      : (defaultStation?.id ?? CUSTOM_STATION_VALUE);

  const handleAddQuickItem = (categoryOverride?: StationCategory) => {
    const category = categoryOverride ?? newCategory;
    const matchingStation =
      categoryOverride !== undefined
        ? (profile.stations.find((s) => s.category === categoryOverride) ??
          profile.stations[0])
        : resolvedNewStationId === CUSTOM_STATION_VALUE
          ? undefined
          : stationById.get(resolvedNewStationId);

    const categoryDefaultLabels: Record<StationCategory, string> = {
      seat: "Passenger",
      baggage: "Baggage Item",
      cargo: "Cargo Load",
      fuel: "Fuel Load",
      other: "Additional Load",
    };

    onAddItem({
      label: matchingStation
        ? `${categoryDefaultLabels[category]} (${matchingStation.name})`
        : categoryDefaultLabels[category],
      category,
      stationId: matchingStation ? matchingStation.id : null,
      customArm: matchingStation ? undefined : 0,
      weight: 0,
      weightUnit: profile.units.weight,
      armUnit: profile.units.arm,
      enabled: true,
    });
  };

  return (
    <Card className="border-border bg-card shadow-xs">
      <CardHeader className="border-b border-border/60">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <CardTitle className="text-base font-semibold">
              Loading Items ({items.length})
            </CardTitle>
            <CardDescription>
              Assign passengers, baggage, cargo, or fuel to aircraft stations or custom
              arms. Moments and CG update immediately.
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleAddQuickItem("seat")}
              className="min-h-11 sm:min-h-9"
            >
              <Plus aria-hidden="true" className="size-3.5" />
              Add Passenger
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleAddQuickItem("baggage")}
              className="min-h-11 sm:min-h-9"
            >
              <Plus aria-hidden="true" className="size-3.5" />
              Add Baggage
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleAddQuickItem("cargo")}
              className="min-h-11 sm:min-h-9"
            >
              <Plus aria-hidden="true" className="size-3.5" />
              Add Cargo
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleAddQuickItem("fuel")}
              className="min-h-11 sm:min-h-9"
            >
              <Plus aria-hidden="true" className="size-3.5" />
              Add Fuel
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 pt-4">
        {items.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border bg-muted/30 p-6 text-center text-sm text-muted-foreground">
            No loading items in this configuration (Empty Aircraft configuration). Use
            the buttons above to add passengers, baggage, cargo, or fuel.
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((item, index) => {
              const linkedStation =
                item.stationId !== null ? stationById.get(item.stationId) : undefined;
              const itemResult =
                result?.status === "valid"
                  ? result.items.find((r) => r.id === item.id)
                  : undefined;
              const rowIssues =
                result?.issues.filter((issue) => issue.itemId === item.id) ?? [];
              const weightIssue = rowIssues.find(
                (i) => i.code === "invalid_item_weight"
              );
              const armIssue = rowIssues.find((i) => i.code === "invalid_item_arm");
              const stationIssue = rowIssues.find((i) => i.code === "unknown_station");

              const selectStationValue =
                item.stationId !== null ? item.stationId : CUSTOM_STATION_VALUE;

              return (
                <div
                  key={item.id}
                  data-testid={`loading-item-row-${index}`}
                  className="rounded-lg border border-border bg-muted/15 p-3.5 transition-colors"
                >
                  <div className="grid gap-3 lg:grid-cols-[auto_minmax(170px,1.5fr)_160px_minmax(180px,1.4fr)_120px_120px_130px_auto] lg:items-end">
                    {/* Enabled Toggle */}
                    <div className="flex items-center gap-2 lg:pb-2">
                      <Checkbox
                        id={`item-enabled-${item.id}`}
                        checked={item.enabled}
                        onCheckedChange={(checked) =>
                          onToggleItem(item.id, Boolean(checked))
                        }
                        aria-label={`Include ${item.label}`}
                      />
                      <Label
                        htmlFor={`item-enabled-${item.id}`}
                        className="text-xs text-muted-foreground lg:sr-only"
                      >
                        Include in calculation
                      </Label>
                    </div>

                    {/* Item Label */}
                    <div className="space-y-1">
                      <Label htmlFor={`item-label-${item.id}`} className="text-xs">
                        Loading Item
                      </Label>
                      <Input
                        id={`item-label-${item.id}`}
                        value={item.label}
                        onChange={(e) =>
                          onUpdateItem(item.id, { label: e.target.value })
                        }
                        placeholder="Item label"
                      />
                    </div>

                    {/* Category */}
                    <div className="space-y-1">
                      <Label htmlFor={`item-cat-${item.id}`} className="text-xs">
                        Category
                      </Label>
                      <Select
                        value={item.category}
                        onValueChange={(value) =>
                          onUpdateItem(item.id, {
                            category: value as StationCategory,
                          })
                        }
                      >
                        <SelectTrigger id={`item-cat-${item.id}`} className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {Object.entries(STATION_CATEGORY_LABELS).map(
                            ([value, label]) => (
                              <SelectItem key={value} value={value}>
                                {label}
                              </SelectItem>
                            )
                          )}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Station Selector */}
                    <div className="space-y-1">
                      <Label htmlFor={`item-station-${item.id}`} className="text-xs">
                        Station
                      </Label>
                      <Select
                        value={selectStationValue}
                        onValueChange={(value) => {
                          if (value === CUSTOM_STATION_VALUE) {
                            onUpdateItem(item.id, {
                              stationId: null,
                              customArm: linkedStation?.arm ?? item.customArm ?? 0,
                            });
                          } else {
                            const nextStation = stationById.get(value);
                            onUpdateItem(item.id, {
                              stationId: value,
                              customArm: undefined,
                              category: nextStation?.category ?? item.category,
                            });
                          }
                        }}
                      >
                        <SelectTrigger
                          id={`item-station-${item.id}`}
                          aria-invalid={Boolean(stationIssue)}
                          className="w-full"
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {profile.stations.map((station) => (
                            <SelectItem key={station.id} value={station.id}>
                              {station.name} ({fmt.formatArm(station.arm)})
                            </SelectItem>
                          ))}
                          {item.stationId !== null && !linkedStation ? (
                            <SelectItem value={item.stationId}>
                              Missing station ({item.stationId})
                            </SelectItem>
                          ) : null}
                          <SelectItem value={CUSTOM_STATION_VALUE}>
                            Custom Arm (relative to datum)
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Arm (Locked to Station or Editable Custom) */}
                    <div className="space-y-1">
                      <div className="flex items-center gap-1">
                        <Label htmlFor={`item-arm-${item.id}`} className="text-xs">
                          Arm ({fmt.armUnit})
                        </Label>
                        <FieldHelpTooltip glossaryKey="arm" />
                      </div>
                      {item.stationId === null ? (
                        <DecimalInput
                          id={`item-arm-${item.id}`}
                          value={fmt.toInputArm(item.customArm)}
                          aria-invalid={Boolean(armIssue)}
                          onValueChange={(val) =>
                            onUpdateItem(item.id, {
                              customArm: fmt.fromInputArm(val) ?? Number.NaN,
                            })
                          }
                        />
                      ) : (
                        <div
                          id={`item-arm-${item.id}`}
                          className="flex h-8 items-center rounded-lg border border-border/80 bg-muted/40 px-2.5 font-mono text-sm text-muted-foreground tabular-nums"
                        >
                          {linkedStation
                            ? fmt.formatArm(linkedStation.arm, { includeUnit: false })
                            : "—"}
                        </div>
                      )}
                    </div>

                    {/* Weight */}
                    <div className="space-y-1">
                      <div className="flex items-center gap-1">
                        <Label htmlFor={`item-weight-${item.id}`} className="text-xs">
                          Weight ({fmt.weightUnit})
                        </Label>
                        <FieldHelpTooltip glossaryKey="weight" />
                      </div>
                      <DecimalInput
                        id={`item-weight-${item.id}`}
                        value={fmt.toInputWeight(item.weight)}
                        aria-invalid={Boolean(weightIssue)}
                        onValueChange={(val) =>
                          onUpdateItem(item.id, {
                            weight: fmt.fromInputWeight(val) ?? Number.NaN,
                          })
                        }
                      />
                    </div>

                    {/* Calculated Moment */}
                    <div className="space-y-1">
                      <span className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
                        Moment ({fmt.momentUnit}){" "}
                        <FieldHelpTooltip glossaryKey="moment" />
                      </span>
                      <div
                        data-testid={`item-moment-${index}`}
                        className="flex h-8 items-center rounded-lg border border-border/70 bg-card px-2.5 font-mono text-sm font-medium text-foreground tabular-nums"
                      >
                        {!item.enabled
                          ? "Excluded"
                          : itemResult
                            ? fmt.formatMoment(itemResult.moment, {
                                includeUnit: false,
                              })
                            : "—"}
                      </div>
                    </div>

                    {/* Remove Button */}
                    <div className="flex justify-end">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Remove ${item.label}`}
                        onClick={() => onRemoveItem(item.id)}
                        className="size-11 text-destructive hover:bg-destructive/10 sm:size-9"
                      >
                        <Trash2 aria-hidden="true" className="size-4" />
                      </Button>
                    </div>
                  </div>

                  {/* Row Issues / Station Info */}
                  {rowIssues.length > 0 ? (
                    <div
                      role="alert"
                      className="mt-2 flex flex-wrap items-center gap-2 text-xs text-destructive"
                    >
                      {rowIssues.map((issue, idx) => (
                        <span key={`${issue.code}-${idx}`}>{issue.message}</span>
                      ))}
                    </div>
                  ) : linkedStation?.maxWeight !== undefined && item.enabled ? (
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span>
                        Station limit: {fmt.formatWeight(linkedStation.maxWeight)}
                      </span>
                      {itemResult?.exceedsItemStationLimit ? (
                        <StatusIndicator
                          variant="caution"
                          label={`Exceeds ${fmt.formatWeight(linkedStation.maxWeight)} limit`}
                        />
                      ) : null}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}

        {/* Custom Station/Item Adder */}
        <div className="flex flex-col gap-3 rounded-lg border border-border/80 bg-muted/25 p-3 sm:flex-row sm:items-end">
          <div className="flex-1 space-y-1">
            <Label htmlFor="custom-add-category" className="text-xs">
              New Item Category
            </Label>
            <Select
              value={newCategory}
              onValueChange={(value) => setNewCategory(value as StationCategory)}
            >
              <SelectTrigger id="custom-add-category" className="w-full bg-card">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(STATION_CATEGORY_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex-1 space-y-1">
            <Label htmlFor="custom-add-station" className="text-xs">
              Target Station
            </Label>
            <Select value={resolvedNewStationId} onValueChange={setNewStationId}>
              <SelectTrigger id="custom-add-station" className="w-full bg-card">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {profile.stations.map((station) => (
                  <SelectItem key={station.id} value={station.id}>
                    {station.name} ({fmt.formatArm(station.arm)})
                  </SelectItem>
                ))}
                <SelectItem value={CUSTOM_STATION_VALUE}>
                  Custom Arm (relative to datum)
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button
            type="button"
            onClick={() => handleAddQuickItem()}
            className="min-h-11 sm:min-h-9"
          >
            <Plus aria-hidden="true" className="size-4" />
            Add Configured Item
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
