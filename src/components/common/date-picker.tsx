"use client";

import * as React from "react";
import { format, isValid, parse } from "date-fns";
import { CalendarIcon, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

interface DatePickerProps {
  id?: string;
  value?: string;
  onChange: (nextValue: string) => void;
  placeholder?: string;
  allowClear?: boolean;
  className?: string;
  disabled?: boolean;
  "aria-label"?: string;
}

function tryParseIsoDate(raw: string | undefined): Date | undefined {
  if (!raw || !/^\d{4}-\d{2}-\d{2}$/.test(raw.trim())) {
    return undefined;
  }
  const parsed = parse(raw.trim(), "yyyy-MM-dd", new Date());
  return isValid(parsed) ? parsed : undefined;
}

/**
 * Accessible calendar date picker built with shadcn/ui Popover + Calendar.
 * Preserves legacy freeform revision strings cleanly if previously stored,
 * while writing standardized YYYY-MM-DD dates whenever a calendar day is picked.
 */
export function DatePicker({
  id,
  value,
  onChange,
  placeholder = "Select date",
  allowClear = false,
  className,
  disabled = false,
  "aria-label": ariaLabel,
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false);
  const parsedDate = React.useMemo(() => tryParseIsoDate(value), [value]);

  const displayLabel = React.useMemo(() => {
    if (parsedDate) {
      return format(parsedDate, "yyyy-MM-dd");
    }
    if (value && value.trim().length > 0) {
      return value.trim();
    }
    return placeholder;
  }, [parsedDate, value, placeholder]);

  return (
    <div className={cn("flex items-center gap-1.5", className)}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="outline"
            disabled={disabled}
            aria-label={ariaLabel ?? displayLabel}
            className={cn(
              "min-h-[44px] w-full justify-start gap-2 font-mono text-left text-xs font-normal sm:text-sm",
              !value?.trim() && "text-muted-foreground"
            )}
          >
            <CalendarIcon className="size-4 shrink-0 text-muted-foreground" />
            <span className="truncate">{displayLabel}</span>
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            selected={parsedDate}
            defaultMonth={parsedDate}
            onSelect={(day) => {
              if (day) {
                onChange(format(day, "yyyy-MM-dd"));
                setOpen(false);
              }
            }}
            captionLayout="dropdown"
          />
        </PopoverContent>
      </Popover>
      {allowClear && value?.trim() ? (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Clear selected date"
          className="min-h-[44px] min-w-[44px] shrink-0"
          onClick={() => onChange("")}
        >
          <X className="size-4" />
        </Button>
      ) : null}
    </div>
  );
}
