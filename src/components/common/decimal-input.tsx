"use client";

import * as React from "react";
import { Input } from "@/components/ui/input";

interface DecimalInputProps extends Omit<
  React.ComponentProps<"input">,
  "value" | "onChange" | "type" | "inputMode"
> {
  value: number | undefined;
  onValueChange: (value: number | undefined) => void;
  allowEmpty?: boolean;
}

const INTERMEDIATE_NUMERIC_PATTERN = /^-?\d*\.?\d*$/;

function formatNumericValue(value: number | undefined): string {
  if (value === undefined || Number.isNaN(value)) {
    return "";
  }
  return String(value);
}

export function DecimalInput({
  value,
  onValueChange,
  allowEmpty = false,
  onBlur,
  ...props
}: DecimalInputProps) {
  const [draft, setDraft] = React.useState<string>(() => formatNumericValue(value));
  const [isFocused, setIsFocused] = React.useState(false);

  const displayedValue = isFocused ? draft : formatNumericValue(value);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const next = event.target.value;
    setDraft(next);

    const trimmed = next.trim();
    if (trimmed === "") {
      onValueChange(allowEmpty ? undefined : Number.NaN);
      return;
    }

    if (trimmed === "-" || trimmed === "." || trimmed === "-.") {
      return;
    }

    if (INTERMEDIATE_NUMERIC_PATTERN.test(trimmed)) {
      const parsed = Number(trimmed);
      onValueChange(Number.isFinite(parsed) ? parsed : Number.NaN);
      return;
    }

    onValueChange(Number.NaN);
  };

  const handleFocus = (event: React.FocusEvent<HTMLInputElement>) => {
    setIsFocused(true);
    setDraft(formatNumericValue(value));
    props.onFocus?.(event);
  };

  const handleBlur = (event: React.FocusEvent<HTMLInputElement>) => {
    setIsFocused(false);
    const trimmed = draft.trim();
    if (trimmed === "") {
      onValueChange(allowEmpty ? undefined : Number.NaN);
    } else if (trimmed === "-" || trimmed === "." || trimmed === "-.") {
      onValueChange(Number.NaN);
    }
    onBlur?.(event);
  };

  return (
    <Input
      {...props}
      type="text"
      inputMode="decimal"
      value={displayedValue}
      onChange={handleChange}
      onFocus={handleFocus}
      onBlur={handleBlur}
    />
  );
}
