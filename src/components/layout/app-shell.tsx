"use client";

import * as React from "react";
import Link from "next/link";
import { Menu, PlaneTakeoff, Ruler, X } from "lucide-react";
import { EducationalNoticeBanner } from "@/components/common/educational-notice-banner";
import { StatusIndicator } from "@/components/common/status-indicator";
import {
  AircraftProfileProvider,
  useAircraftProfiles,
} from "@/components/providers/aircraft-profile-provider";
import { LoadingStateProvider } from "@/components/providers/loading-state-provider";
import { ScenarioProvider } from "@/components/providers/scenario-provider";
import { SettingsProvider } from "@/components/providers/settings-provider";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { NavLinks } from "./nav-links";

function SidebarBrand() {
  return (
    <Link
      href="/"
      className="flex items-center gap-3 rounded-lg px-2 py-1.5 text-white transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:outline-none"
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-sky-500/20 text-sky-300 ring-1 ring-sky-400/30">
        <PlaneTakeoff aria-hidden="true" className="size-5" />
      </span>
      <div className="min-w-0">
        <span className="block truncate text-base font-semibold tracking-tight">
          AeroBalance
        </span>
        <span className="block truncate text-xs text-sky-200/75">
          W&amp;B Educational Sim
        </span>
      </div>
    </Link>
  );
}

function SidebarFooterNote() {
  return (
    <div className="border-t border-sidebar-border px-4 py-3 text-xs text-slate-300/80">
      <p className="font-medium text-slate-200">Educational Release MVP</p>
      <p className="mt-0.5 leading-relaxed">
        Units: lb &amp; in &middot; Fictional demo data only unless source-referenced.
      </p>
    </div>
  );
}

function ActiveProfileHeaderSummary() {
  const { selectedProfile } = useAircraftProfiles();

  if (!selectedProfile) {
    return (
      <div className="hidden items-center gap-2.5 lg:flex">
        <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
          Active Profile
        </span>
        <Separator orientation="vertical" className="h-4" />
        <span className="text-sm font-medium text-foreground">
          No Profile Configured
        </span>
      </div>
    );
  }

  const isDemo = selectedProfile.dataClassification === "demonstration";

  return (
    <div className="hidden min-w-0 items-center gap-2.5 lg:flex">
      <span className="shrink-0 text-xs font-medium tracking-wider text-muted-foreground uppercase">
        Active Profile
      </span>
      <Separator orientation="vertical" className="h-4" />
      <Link
        href="/aircraft"
        className="truncate text-sm font-semibold text-foreground hover:text-sky-700"
      >
        {selectedProfile.name}
      </Link>
      {isDemo ? (
        <StatusIndicator variant="demo" label="Fictional Demo" />
      ) : selectedProfile.validationStatus === "source_referenced" ? (
        <StatusIndicator variant="info" label="Source-Referenced" />
      ) : (
        <StatusIndicator variant="caution" label="Incomplete Source" />
      )}
    </div>
  );
}

function AppShellInner({ children }: { children: React.ReactNode }) {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only z-50 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to main content
      </a>

      {/* Desktop Deep-Navy Navigation Rail */}
      <aside className="hidden border-r border-sidebar-border bg-sidebar text-sidebar-foreground lg:flex lg:w-72 lg:shrink-0 lg:flex-col print:hidden">
        <div className="flex h-16 items-center border-b border-sidebar-border px-4">
          <SidebarBrand />
        </div>
        <NavLinks />
        <SidebarFooterNote />
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Operations Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border bg-card/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8 print:hidden">
          <div className="flex min-w-0 items-center gap-3">
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label="Open navigation menu"
                  className="size-11 shrink-0 lg:hidden"
                >
                  <Menu aria-hidden="true" className="size-5" />
                </Button>
              </SheetTrigger>
              <SheetContent
                side="left"
                showCloseButton={false}
                className="flex w-72 flex-col border-sidebar-border bg-sidebar p-0 text-sidebar-foreground"
              >
                <SheetHeader className="flex flex-row items-center justify-between border-b border-sidebar-border px-4 py-3 text-left">
                  <SheetTitle className="text-white">
                    <SidebarBrand />
                  </SheetTitle>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Close navigation menu"
                    onClick={() => setMobileMenuOpen(false)}
                    className="size-11 shrink-0 text-slate-200 hover:bg-white/10 hover:text-white"
                  >
                    <X aria-hidden="true" className="size-5" />
                  </Button>
                  <SheetDescription className="sr-only">
                    AeroBalance primary section navigation
                  </SheetDescription>
                </SheetHeader>
                <div className="flex-1 overflow-y-auto">
                  <NavLinks onNavigate={() => setMobileMenuOpen(false)} />
                </div>
                <SidebarFooterNote />
              </SheetContent>
            </Sheet>

            <div className="flex min-w-0 items-center gap-2 lg:hidden">
              <PlaneTakeoff
                aria-hidden="true"
                className="size-5 shrink-0 text-primary"
              />
              <span className="truncate text-base font-semibold tracking-tight text-foreground">
                AeroBalance
              </span>
            </div>

            <ActiveProfileHeaderSummary />
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-md border border-border bg-muted/60 px-2.5 py-1 text-xs font-medium text-muted-foreground sm:inline-flex">
              <Ruler aria-hidden="true" className="size-3.5 text-sky-700" />
              <span className="tabular-nums">lb / in</span>
            </span>
            <StatusIndicator variant="info" label="Educational Mode" />
          </div>
        </header>

        <EducationalNoticeBanner />

        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 focus:outline-none sm:px-6 lg:px-8 lg:py-8"
        >
          {children}
        </main>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <AircraftProfileProvider>
      <LoadingStateProvider>
        <ScenarioProvider>
          <SettingsProvider>
            <AppShellInner>{children}</AppShellInner>
          </SettingsProvider>
        </ScenarioProvider>
      </LoadingStateProvider>
    </AircraftProfileProvider>
  );
}
