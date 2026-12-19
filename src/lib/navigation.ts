export type NavGroup = "operations" | "analysis" | "system";

export interface NavItem {
  id: string;
  label: string;
  shortLabel: string;
  href:
    | "/"
    | "/aircraft"
    | "/calculator"
    | "/simulator"
    | "/envelope"
    | "/scenarios"
    | "/reports"
    | "/settings"
    | "/guide";
  description: string;
  phase: string;
  group: NavGroup;
}

export const NAV_GROUPS: { id: NavGroup; label: string }[] = [
  { id: "operations", label: "Flight Operations" },
  { id: "analysis", label: "Analysis & Export" },
  { id: "system", label: "Reference & Setup" },
];

export const NAV_ITEMS: NavItem[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    shortLabel: "Dashboard",
    href: "/",
    description: "Overview of active profile, loading totals, and evaluation state.",
    phase: "Phase 1",
    group: "operations",
  },
  {
    id: "aircraft",
    label: "Aircraft Profiles",
    shortLabel: "Aircraft",
    href: "/aircraft",
    description: "Configure empty weights, stations, limits, and source references.",
    phase: "Phase 2",
    group: "operations",
  },
  {
    id: "calculator",
    label: "Weight & Balance Calculator",
    shortLabel: "Calculator",
    href: "/calculator",
    description: "Interactive station loading table with live weight, moment, and CG.",
    phase: "Phase 4",
    group: "operations",
  },
  {
    id: "simulator",
    label: "Loading Simulator",
    shortLabel: "Simulator",
    href: "/simulator",
    description: "Visual 2D aircraft cabin, fuel, and baggage loading layout.",
    phase: "Phase 6",
    group: "operations",
  },
  {
    id: "envelope",
    label: "CG Envelope",
    shortLabel: "Envelope",
    href: "/envelope",
    description: "Polygonal CG boundary visualization and limit diagnostics.",
    phase: "Phase 5",
    group: "analysis",
  },
  {
    id: "scenarios",
    label: "Scenarios",
    shortLabel: "Scenarios",
    href: "/scenarios",
    description: "Create, duplicate, and compare loading configurations side by side.",
    phase: "Phase 7",
    group: "analysis",
  },
  {
    id: "reports",
    label: "Reports",
    shortLabel: "Reports",
    href: "/reports",
    description: "Generate printable educational PDF weight-and-balance sheets.",
    phase: "Phase 9",
    group: "analysis",
  },
  {
    id: "settings",
    label: "Settings",
    shortLabel: "Settings",
    href: "/settings",
    description: "Preferences, measurement unit display, and local data backup.",
    phase: "Phase 8",
    group: "system",
  },
  {
    id: "guide",
    label: "Help / Educational Guide",
    shortLabel: "Guide",
    href: "/guide",
    description: "Learn weight, arm, moment, datum, and CG envelope principles.",
    phase: "Reference",
    group: "system",
  },
];
