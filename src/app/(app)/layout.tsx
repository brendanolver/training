import { ReactNode } from "react";
import { getCurrentSession } from "@/lib/session";
import { redirect } from "next/navigation";
import { SidebarNav } from "@/components/nav/SidebarNav";
import { BottomNav } from "@/components/nav/BottomNav";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const session = await getCurrentSession();
  if (!session) redirect("/login");

  return (
    <div className="flex min-h-dvh w-full">
      <SidebarNav userName={session.user.name} />
      <div className="flex min-h-dvh w-full flex-1 flex-col">
        <main className="flex-1 px-4 pt-safe pb-24 md:px-8 md:py-8 md:pb-8">
          <div className="mx-auto w-full max-w-3xl">{children}</div>
        </main>
        <BottomNav />
      </div>
    </div>
  );
}
