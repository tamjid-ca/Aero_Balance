"use client";

import { AlertTriangle, CheckCircle2, Info } from "lucide-react";
import { StatusIndicator } from "@/components/common/status-indicator";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { AircraftProfile } from "@/domain/aircraft";
import {
  formatCg,
  formatMoment,
  formatWeight,
  type WeightAndBalanceResult,
} from "@/domain/calculations";

interface CalculationSummaryCardsProps {
  profile: AircraftProfile;
  result: WeightAndBalanceResult | null;
}

export function CalculationSummaryCards({
  profile,
  result,
}: CalculationSummaryCardsProps) {
  const isValid = result?.status === "valid";
  const weightUnit = profile.units.weight;
  const armUnit = profile.units.arm;
  const momentUnit = profile.units.moment;
  const maxTakeoff = profile.weightLimits.maxTakeoffWeight;

  const cards = [
    {
      id: "calc-total-weight",
      label: "Total Loaded Weight",
      value: isValid
        ? formatWeight(result.totalWeight, weightUnit, 1)
        : `— ${weightUnit}`,
      caption:
        isValid && result.emptyWeight !== null && result.additionalWeight !== null
          ? `Empty ${formatWeight(result.emptyWeight, weightUnit, 1)} + Loads ${formatWeight(result.additionalWeight, weightUnit, 1)}`
          : "Resolve input errors to compute total weight",
    },
    {
      id: "calc-total-moment",
      label: "Total Moment",
      value: isValid
        ? formatMoment(result.totalMoment, momentUnit, 0)
        : `— ${momentUnit}`,
      caption:
        isValid && result.emptyMoment !== null && result.additionalMoment !== null
          ? `Empty ${formatMoment(result.emptyMoment, momentUnit, 0)} + Loads ${formatMoment(result.additionalMoment, momentUnit, 0)}`
          : "Moment = Weight × Arm",
    },
    {
      id: "calc-cg",
      label: "Calculated CG",
      value: isValid ? formatCg(result.cg, armUnit, 2) : `— ${armUnit}`,
      caption: isValid
        ? "Total Moment ÷ Total Weight (full internal precision)"
        : "Requires valid inputs and Total Weight > 0",
    },
    {
      id: "calc-zfw",
      label: "Zero-Fuel Weight & CG",
      value: isValid
        ? formatWeight(result.zeroFuelWeight, weightUnit, 1)
        : `— ${weightUnit}`,
      caption: isValid
        ? `Fuel ${formatWeight(result.fuelWeight, weightUnit, 1)} · ZFW CG ${formatCg(result.zeroFuelCg, armUnit, 2)}`
        : maxTakeoff !== undefined
          ? `Profile Max TO: ${formatWeight(maxTakeoff, weightUnit, 0)}`
          : "Fuel excluded from zero-fuel subtotal",
    },
  ];

  return (
    <div className="space-y-4">
      {result && !isValid ? (
        <Alert variant="destructive" role="alert">
          <AlertTriangle aria-hidden="true" className="size-4" />
          <AlertTitle>Calculation Cannot Complete Safely</AlertTitle>
          <AlertDescription>
            <ul className="mt-1 list-disc space-y-1 pl-4">
              {result.issues.map((issue, idx) => (
                <li key={`${issue.code}-${issue.itemId ?? idx}`}>{issue.message}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-sm font-semibold tracking-wider text-muted-foreground uppercase">
            Live Calculation Totals
          </h2>
          {isValid ? (
            <StatusIndicator variant="success" label="Calculation Completed" />
          ) : (
            <StatusIndicator variant="danger" label="Input Attention Needed" />
          )}
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          {isValid ? (
            <CheckCircle2 aria-hidden="true" className="size-3.5 text-emerald-700" />
          ) : (
            <Info aria-hidden="true" className="size-3.5 text-sky-700" />
          )}
          Evaluated live alongside configured weight limits and CG envelope
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <Card key={card.id} className="border-border bg-card shadow-xs">
            <CardHeader className="pb-2">
              <CardDescription className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                {card.label}
              </CardDescription>
              <CardTitle
                data-testid={card.id}
                className="pt-1 font-mono text-2xl font-semibold tracking-tight text-foreground tabular-nums"
              >
                {card.value}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground">{card.caption}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
