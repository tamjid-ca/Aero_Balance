"use client";

import { FieldHelpTooltip } from "@/components/common/field-help-tooltip";
import { StatusIndicator } from "@/components/common/status-indicator";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { AircraftProfile } from "@/domain/aircraft";
import type { WeightAndBalanceResult } from "@/domain/calculations";
import { useUnitFormatters } from "@/hooks/use-unit-formatters";

interface StationBreakdownCardProps {
  profile: AircraftProfile;
  result: WeightAndBalanceResult | null;
}

export function StationBreakdownCard({ profile, result }: StationBreakdownCardProps) {
  const fmt = useUnitFormatters(profile.units);
  if (!result || result.status !== "valid") {
    return null;
  }

  return (
    <Card className="border-border bg-card shadow-xs">
      <CardHeader className="border-b border-border/60">
        <CardTitle className="text-base font-semibold">
          Station Subtotal Breakdown
        </CardTitle>
        <CardDescription>
          Aggregated weight and moment per aircraft station (detects combined multi-item
          compartment exceedances).
        </CardDescription>
      </CardHeader>
      <CardContent className="overflow-x-auto pt-4">
        <table className="w-full min-w-[540px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-border text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              <th className="py-2 pr-4">Station</th>
              <th className="py-2 pr-4">
                <span className="inline-flex items-center gap-1">
                  Arm ({fmt.armUnit}) <FieldHelpTooltip glossaryKey="arm" />
                </span>
              </th>
              <th className="py-2 pr-4">
                <span className="inline-flex items-center gap-1">
                  Subtotal Weight ({fmt.weightUnit}){" "}
                  <FieldHelpTooltip glossaryKey="weight" />
                </span>
              </th>
              <th className="py-2 pr-4">
                <span className="inline-flex items-center gap-1">
                  Subtotal Moment ({fmt.momentUnit}){" "}
                  <FieldHelpTooltip glossaryKey="moment" />
                </span>
              </th>
              <th className="py-2">
                <span className="inline-flex items-center gap-1">
                  Station Limit Check{" "}
                  <FieldHelpTooltip glossaryKey="stationMaxWeight" />
                </span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {result.stationTotals.map((station) => (
              <tr key={station.stationId}>
                <td className="py-2.5 pr-4 font-medium text-foreground">
                  {station.stationName}
                </td>
                <td className="py-2.5 pr-4 font-mono text-muted-foreground tabular-nums">
                  {fmt.formatArm(station.arm, { includeUnit: false })}
                </td>
                <td className="py-2.5 pr-4 font-mono font-medium text-foreground tabular-nums">
                  {fmt.formatWeight(station.totalWeight, { includeUnit: false })}
                </td>
                <td className="py-2.5 pr-4 font-mono text-foreground tabular-nums">
                  {fmt.formatMoment(station.totalMoment, { includeUnit: false })}
                </td>
                <td className="py-2.5">
                  {station.maxWeight === undefined ? (
                    <StatusIndicator variant="neutral" label="No limit set" />
                  ) : station.exceedsMaxWeight ? (
                    <StatusIndicator
                      variant="caution"
                      label={`Exceeds ${fmt.formatWeight(station.maxWeight)}`}
                    />
                  ) : (
                    <StatusIndicator
                      variant="success"
                      label={`Within ${fmt.formatWeight(station.maxWeight)}`}
                    />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
}
