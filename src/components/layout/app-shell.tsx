"use client";

import * as React from "react";
import Link from "next/link";
import {
  ChevronDown,
  Compass,
  PlaneTakeoff,
  Ruler,
  SlidersHorizontal,
} from "lucide-react";
import { EducationalNoticeBanner } from "@/components/common/educational-notice-banner";
import { FieldHelpTooltip } from "@/components/common/field-help-tooltip";
import { StatusIndicator } from "@/components/common/status-indicator";
import {
  AircraftProfileProvider,
  useAircraftProfiles,
} from "@/components/providers/aircraft-profile-provider";
import { LoadingStateProvider } from "@/components/providers/loading-state-provider";
import { ScenarioProvider } from "@/components/providers/scenario-provider";
import {
  SettingsProvider,
  useDisplayPreferences,
  useSettings,
} from "@/components/providers/settings-provider";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { NAV_ITEMS } from "@/lib/navigation";
import { getNavIcon } from "./nav-icons";
import { NavLinks } from "./nav-links";

function SidebarBrand() {
  return (
    <Link
      href="/"
      className="flex items-center gap-3 rounded-lg px-1.5 py-1.5 text-white transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:outline-none group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-sky-500/20 text-sky-300 ring-1 ring-sky-400/30">
        <PlaneTakeoff aria-hidden="true" className="size-5" />
      </span>
      <div className="min-w-0 group-data-[collapsible=icon]:hidden">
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
  const { displayUnits, weightPrecisionDecimals, cgPrecisionDecimals } =
    useDisplayPreferences();

  return (
    <div className="border-t border-sidebar-border px-3 py-3 text-xs text-slate-300/80 group-data-[collapsible=icon]:hidden">
      <p className="font-medium text-slate-200">Educational Release</p>
      <p className="mt-0.5 leading-relaxed">
        Display: {displayUnits.weight} &amp; {displayUnits.arm} (P
        {weightPrecisionDecimals}/{cgPrecisionDecimals}) &middot; Demo data unless
        source-referenced.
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

function HeaderQuickMenus() {
  const { settings, updateSettings } = useSettings();
  const { displayUnits } = useDisplayPreferences();

  return (
    <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
      <div className="flex items-center gap-1">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-label="Global units and decimal precision menu"
              data-testid="topbar-units-menu-trigger"
              className="min-h-11 gap-1.5 px-2.5 font-mono text-xs sm:min-h-9"
            >
              <Ruler aria-hidden="true" className="size-3.5 text-sky-700" />
              <span className="tabular-nums">
                {displayUnits.weight} / {displayUnits.arm}
              </span>
              <span className="hidden text-muted-foreground sm:inline">
                &middot; P{settings.weightPrecisionDecimals}/
                {settings.cgPrecisionDecimals}
              </span>
              <ChevronDown
                aria-hidden="true"
                className="size-3.5 text-muted-foreground"
              />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-64">
            <DropdownMenuLabel className="text-xs font-semibold">
              Measurement Unit System
            </DropdownMenuLabel>
            <DropdownMenuRadioGroup
              value={settings.unitSystem}
              onValueChange={(value) => {
                if (value === "imperial_lb_in" || value === "metric_kg_mm") {
                  updateSettings({ unitSystem: value });
                }
              }}
            >
              <DropdownMenuRadioItem value="imperial_lb_in">
                Imperial (lb &middot; in &middot; lb-in)
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="metric_kg_mm">
                Metric (kg &middot; mm &middot; kg-mm)
              </DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>

            <DropdownMenuSeparator />
            <DropdownMenuLabel className="text-xs font-semibold">
              Weight Display Decimals
            </DropdownMenuLabel>
            <DropdownMenuRadioGroup
              value={String(settings.weightPrecisionDecimals)}
              onValueChange={(value) => {
                const parsed = Number(value);
                if (parsed === 0 || parsed === 1 || parsed === 2) {
                  updateSettings({ weightPrecisionDecimals: parsed });
                }
              }}
            >
              <DropdownMenuRadioItem value="0">
                0 decimals (1,500)
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="1">
                1 decimal (1,500.0)
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="2">
                2 decimals (1,500.00)
              </DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>

            <DropdownMenuSeparator />
            <DropdownMenuLabel className="text-xs font-semibold">
              CG &amp; Arm Decimals
            </DropdownMenuLabel>
            <DropdownMenuRadioGroup
              value={String(settings.cgPrecisionDecimals)}
              onValueChange={(value) => {
                const parsed = Number(value);
                if (parsed === 1 || parsed === 2 || parsed === 3) {
                  updateSettings({ cgPrecisionDecimals: parsed });
                }
              }}
            >
              <DropdownMenuRadioItem value="1">1 decimal (42.9)</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="2">
                2 decimals (42.92)
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="3">
                3 decimals (42.923)
              </DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>

            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/settings" className="cursor-pointer gap-2">
                <SlidersHorizontal className="size-3.5" />
                <span>All Display &amp; Storage Settings</span>
              </Link>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <span className="hidden sm:inline-flex">
          <FieldHelpTooltip glossaryKey="unitSystem" side="bottom" />
        </span>
      </div>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label="Workspace quick jump menu"
            className="hidden min-h-9 gap-1.5 px-2.5 text-xs sm:inline-flex"
          >
            <Compass aria-hidden="true" className="size-3.5 text-muted-foreground" />
            <span>Workspace</span>
            <ChevronDown
              aria-hidden="true"
              className="size-3.5 text-muted-foreground"
            />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel className="text-xs font-semibold">
            Quick Navigation
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          {NAV_ITEMS.map((item) => {
            const Icon = getNavIcon(item.id);
            return (
              <DropdownMenuItem key={item.id} asChild>
                <Link href={item.href} className="cursor-pointer gap-2">
                  <Icon className="size-3.5 text-muted-foreground" />
                  <span>{item.shortLabel}</span>
                </Link>
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>

      <div className="hidden md:inline-flex">
        <StatusIndicator variant="info" label="Educational Mode" />
      </div>
    </div>
  );
}

function AppShellInner({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider
      style={
        {
          "--sidebar-width": "17.5rem",
          "--sidebar-width-icon": "3.5rem",
        } as React.CSSProperties
      }
    >
      <a
        href="#main-content"
        className="sr-only z-50 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to main content
      </a>

      <Sidebar
        collapsible="icon"
        className="border-r border-sidebar-border bg-sidebar text-sidebar-foreground print:hidden"
      >
        <SidebarHeader className="h-16 justify-center border-b border-sidebar-border px-3">
          <SidebarBrand />
        </SidebarHeader>
        <SidebarContent className="py-2">
          <NavLinks />
        </SidebarContent>
        <SidebarFooter className="p-0">
          <SidebarFooterNote />
        </SidebarFooter>
        <SidebarRail />
      </Sidebar>

      <div className="relative flex min-h-svh min-w-0 flex-1 flex-col bg-background text-foreground">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-2 border-b border-border bg-card/95 px-3 backdrop-blur-sm sm:px-6 lg:px-8 print:hidden">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <SidebarTrigger
              aria-label="Open navigation menu"
              className="size-11 shrink-0 border border-border/70 bg-background md:size-9"
            />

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

          <HeaderQuickMenus />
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
    </SidebarProvider>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <TooltipProvider delayDuration={150}>
      <AircraftProfileProvider>
        <LoadingStateProvider>
          <ScenarioProvider>
            <SettingsProvider>
              <AppShellInner>{children}</AppShellInner>
            </SettingsProvider>
          </ScenarioProvider>
        </LoadingStateProvider>
      </AircraftProfileProvider>
    </TooltipProvider>
  );
}
