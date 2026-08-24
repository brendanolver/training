import Link from "next/link";
import { requireUserId } from "@/lib/session";
import { getPrimaryProgram, getUserTimezone } from "@/lib/queries/today";
import { getProgramSessionsInRange, getAllProgramSessions, groupByWeek, mondayOf, addDaysIso } from "@/lib/queries/plan";
import { todayInTimezone, formatDateAu } from "@/lib/units";
import { SessionRow } from "@/components/plan/SessionRow";
import { MonthCalendar } from "@/components/plan/MonthCalendar";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";
import { CalendarListIcon, PlanIcon } from "@/components/ui/icons";

function TabLink({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={`flex h-10 flex-1 items-center justify-center rounded-lg text-sm font-medium transition-standard ${
        active ? "bg-accent text-accent-ink" : "text-text-muted hover:text-text"
      }`}
    >
      {children}
    </Link>
  );
}

export default async function PlanPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; scope?: string; date?: string; month?: string }>;
}) {
  const userId = await requireUserId();
  const timezone = await getUserTimezone(userId);
  const today = todayInTimezone(timezone);
  const program = await getPrimaryProgram(userId);
  const params = await searchParams;

  if (!program) {
    return (
      <div className="flex flex-col gap-6">
        <h1 className="text-2xl font-semibold">Plan</h1>
        <EmptyState
          title="No active program"
          description="Create a program to see your plan here."
          action={<Button href="/programs/new">Create a program</Button>}
        />
      </div>
    );
  }

  const view = params.view === "calendar" ? "calendar" : "list";
  const scope = params.scope === "program" ? "program" : "week";
  const anchorDate = params.date ?? today;
  const weekStart = mondayOf(anchorDate);
  const weekEnd = addDaysIso(weekStart, 6);
  const month = params.month ?? today.slice(0, 7);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Plan</h1>
        <Button href={`/plan/new?date=${anchorDate}`} size="md" variant="secondary">
          + Add session
        </Button>
      </div>
      <p className="-mt-3 text-sm text-text-muted">{program.name}</p>

      <div className="flex gap-1 rounded-xl border border-border bg-surface-inset p-1">
        <TabLink href={`/plan?view=list&scope=${scope}&date=${anchorDate}`} active={view === "list"}>
          <CalendarListIcon width={16} height={16} />
          <span className="ml-1.5">List</span>
        </TabLink>
        <TabLink href={`/plan?view=calendar&month=${month}`} active={view === "calendar"}>
          <PlanIcon width={16} height={16} />
          <span className="ml-1.5">Calendar</span>
        </TabLink>
      </div>

      {view === "calendar" ? (
        <>
          <div className="flex items-center justify-between">
            <Link href={`/plan?view=calendar&month=${shiftMonth(month, -1)}`} className="text-sm text-text-muted hover:text-text">
              ← Prev
            </Link>
            <p className="font-medium">{monthLabel(month)}</p>
            <Link href={`/plan?view=calendar&month=${shiftMonth(month, 1)}`} className="text-sm text-text-muted hover:text-text">
              Next →
            </Link>
          </div>
          <MonthCalendar
            monthIso={month}
            today={today}
            sessions={await getProgramSessionsInRange(program.id, `${month}-01`, addDaysIso(`${month}-01`, 41))}
          />
        </>
      ) : (
        <>
          <div className="flex gap-1 rounded-xl border border-border bg-surface-inset p-1">
            <TabLink href={`/plan?view=list&scope=week&date=${anchorDate}`} active={scope === "week"}>
              Week
            </TabLink>
            <TabLink href={`/plan?view=list&scope=program`} active={scope === "program"}>
              Full program
            </TabLink>
          </div>

          {scope === "week" ? (
            <>
              <div className="flex items-center justify-between">
                <Link href={`/plan?view=list&scope=week&date=${addDaysIso(weekStart, -7)}`} className="text-sm text-text-muted hover:text-text">
                  ← Prev week
                </Link>
                <p className="text-sm font-medium">
                  {formatDateAu(weekStart)} – {formatDateAu(weekEnd)}
                </p>
                <Link href={`/plan?view=list&scope=week&date=${addDaysIso(weekStart, 7)}`} className="text-sm text-text-muted hover:text-text">
                  Next week →
                </Link>
              </div>
              <WeekList programId={program.id} weekStart={weekStart} weekEnd={weekEnd} highlightDate={params.date} today={today} />
            </>
          ) : (
            <ProgramList programId={program.id} />
          )}
        </>
      )}
    </div>
  );
}

async function WeekList({
  programId,
  weekStart,
  weekEnd,
  highlightDate,
  today,
}: {
  programId: string;
  weekStart: string;
  weekEnd: string;
  highlightDate?: string;
  today: string;
}) {
  const sessions = await getProgramSessionsInRange(programId, weekStart, weekEnd);
  if (sessions.length === 0) {
    return <EmptyState title="Nothing scheduled this week" />;
  }
  return (
    <div className="flex flex-col gap-2">
      {sessions.map((s) => (
        <div key={s.id} className={highlightDate === s.scheduledDate ? "rounded-xl ring-2 ring-accent" : ""}>
          <p className="mb-1 ml-1 text-xs text-text-muted">
            {formatDateAu(s.scheduledDate)}
            {s.scheduledDate === today ? " · Today" : ""}
          </p>
          <SessionRow session={s} />
        </div>
      ))}
    </div>
  );
}

async function ProgramList({ programId }: { programId: string }) {
  const sessions = await getAllProgramSessions(programId);
  const weeks = groupByWeek(sessions);
  return (
    <div className="flex flex-col gap-4">
      {weeks.map(([weekStart, weekSessions]) => (
        <details key={weekStart} className="rounded-xl border border-border bg-surface-inset p-3" open>
          <summary className="cursor-pointer text-sm font-medium text-text-muted [&::-webkit-details-marker]:hidden">
            Week of {formatDateAu(weekStart)}
          </summary>
          <div className="mt-3 flex flex-col gap-2">
            {weekSessions.map((s) => (
              <SessionRow key={s.id} session={s} />
            ))}
          </div>
        </details>
      ))}
    </div>
  );
}

function shiftMonth(monthIso: string, delta: number): string {
  const [y, m] = monthIso.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

function monthLabel(monthIso: string): string {
  const [y, m] = monthIso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-AU", { month: "long", year: "numeric", timeZone: "UTC" });
}
