import type * as React from "react";
import { StatusIndicator, type StatusVariant } from "./status-indicator";

interface PageHeaderProps {
  title: string;
  description: string;
  status?: {
    label: string;
    variant: StatusVariant;
  };
  actions?: React.ReactNode;
}

export function PageHeader({ title, description, status, actions }: PageHeaderProps) {
  return (
    <header className="flex flex-col gap-4 border-b border-border/80 pb-5 sm:flex-row sm:items-start sm:justify-between">
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            {title}
          </h1>
          {status ? (
            <StatusIndicator variant={status.variant} label={status.label} />
          ) : null}
        </div>
        <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          {description}
        </p>
      </div>
      {actions ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
      ) : null}
    </header>
  );
}
