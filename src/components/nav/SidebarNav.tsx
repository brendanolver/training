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
import { LogoutButton } from "./LogoutButton";

const ICONS = {
  today: TodayIcon,
  plan: PlanIcon,
  progress: ProgressIcon,
  programs: ProgramsIcon,
  settings: SettingsIcon,
};

export function SidebarNav({ userName }: { userName: string }) {
  const pathname = usePathname();

  return (
    <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-border bg-surface-raised px-4 py-6 md:flex">
      <div className="mb-8 px-2">
        <p className="text-sm text-text-muted">Training Tracker</p>
        <p className="truncate font-medium">{userName}</p>
      </div>
      <nav aria-label="Primary" className="flex-1">
        <ul className="flex flex-col gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = ICONS[item.icon];
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-standard ${
                    active ? "bg-accent-soft text-accent" : "text-text-muted hover:bg-surface-inset hover:text-text"
                  }`}
                >
                  <Icon width={20} height={20} />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <LogoutButton />
    </aside>
  );
}
