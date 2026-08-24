"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_ITEMS } from "./nav-items";
import {
  TodayIcon,
  PlanIcon,
  ProgressIcon,
  ProgramsIcon,
  SettingsIcon,
} from "@/components/ui/icons";

const ICONS = {
  today: TodayIcon,
  plan: PlanIcon,
  progress: ProgressIcon,
  programs: ProgramsIcon,
  settings: SettingsIcon,
};

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 backdrop-blur pb-safe md:hidden"
    >
      <ul className="flex items-stretch justify-between px-1">
        {NAV_ITEMS.map((item) => {
          const Icon = ICONS[item.icon];
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-[3.25rem] flex-col items-center justify-center gap-0.5 pt-2 text-[11px] font-medium transition-standard ${
                  active ? "text-accent" : "text-text-muted"
                }`}
              >
                <Icon width={22} height={22} />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
