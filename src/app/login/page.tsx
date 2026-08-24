import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/session";
import { PinLoginForm } from "./PinLoginForm";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const session = await getCurrentSession();
  if (session) redirect("/today");

  const { next } = await searchParams;

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 pt-safe pb-safe">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 h-12 w-12 rounded-2xl bg-accent" aria-hidden />
          <h1 className="text-xl font-semibold">Training Tracker</h1>
          <p className="mt-1 text-sm text-text-muted">Enter your PIN to see today&apos;s session.</p>
        </div>
        <PinLoginForm next={next && next.startsWith("/") ? next : "/today"} />
      </div>
    </main>
  );
}
