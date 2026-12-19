import {
  BookOpen,
  Crosshair,
  FileText,
  GitCompareArrows,
  LayoutDashboard,
  Plane,
  Scale,
  Settings,
  SlidersHorizontal,
  type LucideIcon,
} from "lucide-react";

const NAV_ICON_MAP: Record<string, LucideIcon> = {
  dashboard: LayoutDashboard,
  aircraft: Plane,
  calculator: Scale,
  simulator: SlidersHorizontal,
  envelope: Crosshair,
  scenarios: GitCompareArrows,
  reports: FileText,
  settings: Settings,
  guide: BookOpen,
};

export function getNavIcon(id: string): LucideIcon {
  return NAV_ICON_MAP[id] ?? LayoutDashboard;
}
