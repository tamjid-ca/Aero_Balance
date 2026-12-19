"use client";

import * as React from "react";
import { Info } from "lucide-react";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/components/ui/hover-card";
import { AVIATION_GLOSSARY, type AviationGlossaryKey } from "@/lib/aviation-glossary";
import { cn } from "@/lib/utils";

interface AviationHoverCardProps {
  glossaryKey: AviationGlossaryKey;
  children?: React.ReactNode;
  className?: string;
  align?: "start" | "center" | "end";
}

/**
 * Rich hover inspection card translating technical weight & balance variables
 * into plain-English beginner concepts with practical examples.
 */
export function AviationHoverCard({
  glossaryKey,
  children,
  className,
  align = "start",
}: AviationHoverCardProps) {
  const entry = AVIATION_GLOSSARY[glossaryKey];

  return (
    <HoverCard openDelay={150} closeDelay={100}>
      <HoverCardTrigger asChild>
        {children ?? (
          <button
            type="button"
            aria-label={`Inspect ${entry.title}`}
            className={cn(
              "inline-flex items-center gap-1 rounded px-1 py-0.5 text-xs font-medium text-muted-foreground underline decoration-dotted underline-offset-4 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              className
            )}
          >
            <span>{entry.title}</span>
            <Info className="size-3 shrink-0" aria-hidden="true" />
          </button>
        )}
      </HoverCardTrigger>
      <HoverCardContent align={align} className="w-80 space-y-2 p-3.5 text-left">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-semibold text-foreground">{entry.title}</p>
          <span className="rounded bg-primary/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-primary">
            Beginner Guide
          </span>
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">
          {entry.whatItIs}
        </p>
        <div className="rounded-md bg-muted/60 p-2 text-xs leading-relaxed text-foreground">
          <span className="font-semibold">Why it matters: </span>
          {entry.whyItMatters}
        </div>
        <p className="font-mono text-[11px] text-muted-foreground">
          Example: {entry.example}
        </p>
      </HoverCardContent>
    </HoverCard>
  );
}
