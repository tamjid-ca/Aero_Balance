import type { StatusVariant } from "@/components/common/status-indicator";
import type { LoadingEvaluationResult } from "@/domain/envelope";

export function getWeightLimitsBadge(
  state: LoadingEvaluationResult["weightLimitsState"] | undefined
): { label: string; variant: StatusVariant } {
  switch (state) {
    case "within_limits":
      return { label: "Within Limits", variant: "success" };
    case "exceeds_limits":
      return { label: "Exceeds Limits", variant: "danger" };
    case "unavailable":
      return { label: "Unavailable", variant: "caution" };
    default:
      return { label: "Not Evaluated", variant: "neutral" };
  }
}

export function getCgEnvelopeBadge(
  state: LoadingEvaluationResult["cgEnvelopeState"] | undefined
): { label: string; variant: StatusVariant } {
  switch (state) {
    case "inside_envelope":
      return { label: "Inside Envelope", variant: "success" };
    case "outside_envelope":
      return { label: "Outside Envelope", variant: "danger" };
    case "unavailable":
      return { label: "Unavailable", variant: "caution" };
    default:
      return { label: "Not Evaluated", variant: "neutral" };
  }
}
