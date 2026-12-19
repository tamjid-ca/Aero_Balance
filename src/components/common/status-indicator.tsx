import {
  AlertTriangle,
  CheckCircle2,
  FlaskConical,
  HelpCircle,
  Info,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type StatusVariant =
  "neutral" | "info" | "success" | "caution" | "danger" | "demo";

interface StatusIndicatorProps {
  variant: StatusVariant;
  label: string;
  className?: string;
}

const VARIANT_CONFIG: Record<
  StatusVariant,
  {
    styles: string;
    Icon: typeof Info;
  }
> = {
  neutral: {
    styles: "border-slate-300 bg-slate-100 text-slate-800",
    Icon: HelpCircle,
  },
  info: {
    styles: "border-sky-300 bg-sky-50 text-sky-900",
    Icon: Info,
  },
  success: {
    styles: "border-emerald-300 bg-emerald-50 text-emerald-900",
    Icon: CheckCircle2,
  },
  caution: {
    styles: "border-amber-300 bg-amber-50 text-amber-950",
    Icon: AlertTriangle,
  },
  danger: {
    styles: "border-rose-300 bg-rose-50 text-rose-950",
    Icon: XCircle,
  },
  demo: {
    styles: "border-cyan-400 bg-cyan-50 text-cyan-950",
    Icon: FlaskConical,
  },
};

export function StatusIndicator({ variant, label, className }: StatusIndicatorProps) {
  const { styles, Icon } = VARIANT_CONFIG[variant];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-tight",
        styles,
        className
      )}
    >
      <Icon aria-hidden="true" className="size-3.5 shrink-0" />
      <span>{label}</span>
    </span>
  );
}
