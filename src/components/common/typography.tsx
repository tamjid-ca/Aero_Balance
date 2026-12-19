import * as React from "react";
import { cn } from "@/lib/utils";

export function TypographyH1({ className, ...props }: React.ComponentProps<"h1">) {
  return (
    <h1
      className={cn(
        "scroll-m-20 text-2xl font-bold tracking-tight text-foreground sm:text-3xl",
        className
      )}
      {...props}
    />
  );
}

export function TypographyH2({ className, ...props }: React.ComponentProps<"h2">) {
  return (
    <h2
      className={cn(
        "scroll-m-20 text-lg font-semibold tracking-tight text-foreground first:mt-0 sm:text-xl",
        className
      )}
      {...props}
    />
  );
}

export function TypographyH3({ className, ...props }: React.ComponentProps<"h3">) {
  return (
    <h3
      className={cn(
        "scroll-m-20 text-base font-semibold tracking-tight text-foreground",
        className
      )}
      {...props}
    />
  );
}

export function TypographyP({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      className={cn(
        "text-sm leading-relaxed text-foreground [&:not(:first-child)]:mt-2",
        className
      )}
      {...props}
    />
  );
}

export function TypographyLead({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      className={cn(
        "text-sm leading-relaxed text-muted-foreground sm:text-base",
        className
      )}
      {...props}
    />
  );
}

export function TypographyMuted({ className, ...props }: React.ComponentProps<"p">) {
  return <p className={cn("text-xs text-muted-foreground", className)} {...props} />;
}

export function TypographySmall({
  className,
  ...props
}: React.ComponentProps<"small">) {
  return (
    <small className={cn("text-xs font-medium leading-none", className)} {...props} />
  );
}
