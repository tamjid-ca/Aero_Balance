import { normalizeSignedZero } from "./units";

const NEGATIVE_ZERO_FORMATTED = /^-0(?:\.0+)?$/;

function formatNumericCore(
  value: number | null | undefined,
  decimals: number,
  fallback: string
): { numeric: number; formatted: string } | null {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return null;
  }

  const safeDecimals = Math.max(0, Math.min(8, Math.trunc(decimals)));
  const cleanValue = normalizeSignedZero(value);
  const formatter = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: safeDecimals,
    maximumFractionDigits: safeDecimals,
  });

  let formatted = formatter.format(cleanValue);
  if (NEGATIVE_ZERO_FORMATTED.test(formatted)) {
    formatted = formatted.slice(1);
  }

  if (formatted === "") {
    return { numeric: cleanValue, formatted: fallback };
  }

  return { numeric: cleanValue, formatted };
}

function appendUnit(formattedNumber: string, unit?: string): string {
  return unit ? `${formattedNumber} ${unit}` : formattedNumber;
}

export function formatWeight(
  value: number | null | undefined,
  unit?: string,
  decimals = 1,
  fallback = "—"
): string {
  const result = formatNumericCore(value, decimals, fallback);
  if (!result) {
    return fallback;
  }
  return appendUnit(result.formatted, unit);
}

export function formatArm(
  value: number | null | undefined,
  unit?: string,
  decimals = 2,
  fallback = "—"
): string {
  const result = formatNumericCore(value, decimals, fallback);
  if (!result) {
    return fallback;
  }
  return appendUnit(result.formatted, unit);
}

export function formatMoment(
  value: number | null | undefined,
  unit?: string,
  decimals = 0,
  fallback = "—"
): string {
  const result = formatNumericCore(value, decimals, fallback);
  if (!result) {
    return fallback;
  }
  return appendUnit(result.formatted, unit);
}

export function formatCg(
  value: number | null | undefined,
  unit?: string,
  decimals = 2,
  fallback = "—"
): string {
  const result = formatNumericCore(value, decimals, fallback);
  if (!result) {
    return fallback;
  }
  return appendUnit(result.formatted, unit);
}

export function formatSignedDelta(
  value: number | null | undefined,
  unit?: string,
  decimals = 2,
  fallback = "—"
): string {
  const result = formatNumericCore(value, decimals, fallback);
  if (!result) {
    return fallback;
  }

  const isDisplayedZero = /^0(?:\.0+)?$/.test(result.formatted);
  const prefixed =
    result.numeric > 0 && !isDisplayedZero ? `+${result.formatted}` : result.formatted;

  return appendUnit(prefixed, unit);
}
