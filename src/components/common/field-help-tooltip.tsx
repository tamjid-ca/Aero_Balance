"use client";

import * as React from "react";
import { Info } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { AVIATION_GLOSSARY, type AviationGlossaryKey } from "@/lib/aviation-glossary";
import { cn } from "@/lib/utils";

interface FieldHelpTooltipProps {
  glossaryKey?: AviationGlossaryKey;
  title?: string;
  description?: string;
  whyItMatters?: string;
  example?: string;
  className?: string;
  side?: "top" | "right" | "bottom" | "left";
}

export function FieldHelpTooltip({
  glossaryKey,
  title,
  description,
  whyItMatters,
  example,
  className,
  side = "top",
}: FieldHelpTooltipProps) {
  const [open, setOpen] = React.useState(false);
  const entry = glossaryKey ? AVIATION_GLOSSARY[glossaryKey] : undefined;
  const resolvedTitle = title ?? entry?.title ?? "Field Explanation";
  const resolvedWhat = description ?? entry?.whatItIs ?? "";
  const resolvedWhy = whyItMatters ?? entry?.whyItMatters;
  const resolvedExample = example ?? entry?.example;

  return (
    <TooltipProvider delayDuration={150}>
      <Tooltip open={open} onOpenChange={setOpen}>
        <TooltipTrigger asChild>
          <button
            type="button"
            aria-label="Inspect plain-English explanation"
            title={`Explain ${resolvedTitle}`}
            data-testid={glossaryKey ? `tooltip-${glossaryKey}` : undefined}
            onClick={() => setOpen((prev) => !prev)}
            className={cn(
              "inline-flex size-5 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring print:hidden",
              className
            )}
          >
            <Info className="size-3.5" aria-hidden="true" />
          </button>
        </TooltipTrigger>
        <TooltipContent
          side={side}
          className="max-w-xs flex-col items-start gap-1.5 px-3 py-2.5 text-left leading-relaxed"
        >
          <p className="font-semibold">{resolvedTitle}</p>
          {resolvedWhat ? (
            <p className="text-[11px] leading-snug opacity-95">{resolvedWhat}</p>
          ) : null}
          {resolvedWhy ? (
            <p className="border-t border-background/20 pt-1 text-[11px] leading-snug opacity-85">
              <span className="font-medium">Why it matters:</span> {resolvedWhy}
            </p>
          ) : null}
          {resolvedExample ? (
            <p className="font-mono text-[10px] opacity-80">e.g. {resolvedExample}</p>
          ) : null}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
