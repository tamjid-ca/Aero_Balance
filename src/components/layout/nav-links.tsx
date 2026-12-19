"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { NAV_GROUPS, NAV_ITEMS } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import { getNavIcon } from "./nav-icons";

interface NavLinksProps {
  onNavigate?: () => void;
}

export function NavLinks({ onNavigate }: NavLinksProps) {
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();

  return (
    <nav aria-label="Primary navigation" className="flex flex-col gap-1">
      {NAV_GROUPS.map((group) => {
        const groupItems = NAV_ITEMS.filter((item) => item.group === group.id);
        return (
          <SidebarGroup key={group.id}>
            <SidebarGroupLabel className="text-[11px] font-semibold tracking-wider text-sky-200/70 uppercase">
              {group.label}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="gap-1">
                {groupItems.map((item) => {
                  const Icon = getNavIcon(item.id);
                  const isActive =
                    item.href === "/"
                      ? pathname === "/"
                      : pathname === item.href || pathname.startsWith(`${item.href}/`);

                  return (
                    <SidebarMenuItem key={item.id}>
                      <SidebarMenuButton
                        asChild
                        isActive={isActive}
                        tooltip={item.label}
                        className={cn(
                          "min-h-10 gap-3 rounded-lg border-l-2 px-3 py-2 text-sm font-medium transition-colors",
                          isActive
                            ? "border-sky-400 bg-sky-500/15 text-white hover:bg-sky-500/20 hover:text-white"
                            : "border-transparent text-slate-200/90 hover:bg-white/8 hover:text-white"
                        )}
                      >
                        <Link
                          href={item.href}
                          aria-current={isActive ? "page" : undefined}
                          onClick={() => {
                            setOpenMobile(false);
                            onNavigate?.();
                          }}
                        >
                          <Icon
                            aria-hidden="true"
                            className={cn(
                              "size-4 shrink-0",
                              isActive ? "text-sky-300" : "text-slate-300/80"
                            )}
                          />
                          <span>{item.label}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        );
      })}
    </nav>
  );
}
