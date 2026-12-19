"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_GROUPS, NAV_ITEMS } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import { getNavIcon } from "./nav-icons";

interface NavLinksProps {
  onNavigate?: () => void;
}

export function NavLinks({ onNavigate }: NavLinksProps) {
  const pathname = usePathname();

  return (
    <nav aria-label="Primary navigation" className="flex-1 space-y-6 px-3 py-4">
      {NAV_GROUPS.map((group) => {
        const groupItems = NAV_ITEMS.filter((item) => item.group === group.id);
        return (
          <div key={group.id} className="space-y-1.5">
            <p className="px-3 text-[11px] font-semibold tracking-wider text-sky-200/70 uppercase">
              {group.label}
            </p>
            <ul className="space-y-1">
              {groupItems.map((item) => {
                const Icon = getNavIcon(item.id);
                const isActive =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname === item.href || pathname.startsWith(`${item.href}/`);

                return (
                  <li key={item.id}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={isActive ? "page" : undefined}
                      className={cn(
                        "flex min-h-11 items-center gap-3 rounded-lg border-l-2 px-3 py-2 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:outline-none",
                        isActive
                          ? "border-sky-400 bg-sky-500/15 text-white"
                          : "border-transparent text-slate-200/90 hover:bg-white/8 hover:text-white"
                      )}
                    >
                      <Icon
                        aria-hidden="true"
                        className={cn(
                          "size-4 shrink-0",
                          isActive ? "text-sky-300" : "text-slate-300/80"
                        )}
                      />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}
