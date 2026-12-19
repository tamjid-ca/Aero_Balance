"use client";

import { StatusIndicator } from "@/components/common/status-indicator";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { AircraftProfile } from "@/domain/aircraft";
import {
  formatArm,
  formatMoment,
  formatWeight,
  type WeightAndBalanceResult,
} from "@/domain/calculations";

interface StationBreakdownCardProps {
  profile: AircraftProfile;
  result: WeightAndBalanceResult | null;
}

export function StationBreakdownCard({ profile, result }: StationBreakdownCardProps) {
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
              <th className="py-2 pr-4">Arm ({profile.units.arm})</th>
              <th className="py-2 pr-4">Subtotal Weight ({profile.units.weight})</th>
              <th className="py-2 pr-4">Subtotal Moment ({profile.units.moment})</th>
              <th className="py-2">Station Limit Check</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {result.stationTotals.map((station) => (
              <tr key={station.stationId}>
                <td className="py-2.5 pr-4 font-medium text-foreground">
                  {station.stationName}
                </td>
                <td className="py-2.5 pr-4 font-mono text-muted-foreground tabular-nums">
                  {formatArm(station.arm, undefined, 2)}
                </td>
                <td className="py-2.5 pr-4 font-mono font-medium text-foreground tabular-nums">
                  {formatWeight(station.totalWeight, undefined, 1)}
                </td>
                <td className="py-2.5 pr-4 font-mono text-foreground tabular-nums">
                  {formatMoment(station.totalMoment, undefined, 0)}
                </td>
                <td className="py-2.5">
                  {station.maxWeight === undefined ? (
                    <StatusIndicator variant="neutral" label="No limit set" />
                  ) : station.exceedsMaxWeight ? (
                    <StatusIndicator
                      variant="caution"
                      label={`Exceeds ${station.maxWeight} ${profile.units.weight}`}
                    />
                  ) : (
                    <StatusIndicator
                      variant="success"
                      label={`Within ${station.maxWeight} ${profile.units.weight}`}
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
