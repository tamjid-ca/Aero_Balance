import type * as React from "react";
import { StatusIndicator, type StatusVariant } from "./status-indicator";
import { TypographyH1, TypographyLead } from "./typography";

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
          <TypographyH1 className="font-semibold">{title}</TypographyH1>
          {status ? (
            <StatusIndicator variant={status.variant} label={status.label} />
          ) : null}
        </div>
        <TypographyLead className="max-w-3xl">{description}</TypographyLead>
      </div>
      {actions ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
      ) : null}
    </header>
  );
}
