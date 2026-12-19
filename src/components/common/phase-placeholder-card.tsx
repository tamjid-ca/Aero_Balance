import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { StatusIndicator } from "./status-indicator";

interface PhasePlaceholderCardProps {
  moduleName: string;
  targetPhase: string;
  summary: string;
  plannedCapabilities: string[];
  safetyNotes?: string[];
}

export function PhasePlaceholderCard({
  moduleName,
  targetPhase,
  summary,
  plannedCapabilities,
  safetyNotes,
}: PhasePlaceholderCardProps) {
  return (
    <Card className="border-border bg-card shadow-xs">
      <CardHeader className="border-b border-border/60">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Compass aria-hidden="true" className="size-4" />
            </span>
            <CardTitle className="text-lg font-semibold text-foreground">
              {moduleName}
            </CardTitle>
          </div>
          <StatusIndicator variant="info" label={`Scheduled for ${targetPhase}`} />
        </div>
        <CardDescription className="pt-1 text-sm text-muted-foreground">
          {summary}
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-6 pt-5 md:grid-cols-2">
        <div className="space-y-2.5">
          <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            Planned Module Scope
          </h2>
          <ul className="space-y-2 text-sm text-foreground">
            {plannedCapabilities.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <span
                  aria-hidden="true"
                  className="mt-1.5 size-1.5 shrink-0 rounded-full bg-sky-600"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="space-y-2.5 rounded-lg border border-border/80 bg-muted/40 p-4">
          <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            Domain & Integrity Safeguards
          </h2>
          <ul className="space-y-2 text-sm text-muted-foreground">
            {(
              safetyNotes ?? [
                "Calculations will derive strictly from the pure domain engine under src/domain/.",
                "No calculated weights, moments, CG positions, or aircraft specs are hardcoded into UI views.",
                "Demonstration aircraft profiles will remain visibly labeled as fictional educational data.",
              ]
            ).map((note) => (
              <li key={note} className="flex items-start gap-2">
                <span
                  aria-hidden="true"
                  className="mt-1.5 size-1.5 shrink-0 rounded-full bg-slate-400"
                />
                <span>{note}</span>
              </li>
            ))}
          </ul>
        </div>
      </CardContent>
      <CardFooter className="justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          Phase 1 establishes the navigation shell and design system without dummy
          calculations.
        </p>
        <Button asChild variant="outline" size="sm" className="min-h-11 sm:min-h-9">
          <Link href="/">
            <ArrowLeft aria-hidden="true" className="size-4" />
            Back to Dashboard
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
