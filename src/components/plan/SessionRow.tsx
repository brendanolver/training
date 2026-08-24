import Link from "next/link";
import { SessionTypeBadge, StatusBadge } from "@/components/ui/Badge";
import { formatDistanceKm, formatDuration } from "@/lib/units";

interface RowSession {
  id: string;
  title: string;
  sessionType: string;
  runSubtype: string | null;
  status: string;
  isOptional: boolean;
  plannedDistanceMeters: number | null;
  plannedDurationSeconds: number | null;
}

export function SessionRow({ session }: { session: RowSession }) {
  return (
    <Link
      href={`/plan/${session.id}`}
      className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-raised px-4 py-3 transition-standard hover:border-text-muted active:scale-[0.99]"
    >
      <div className="min-w-0">
        <p className="truncate font-medium">
          {session.title}
          {session.isOptional ? <span className="ml-1.5 text-xs text-text-muted">(optional)</span> : null}
        </p>
        <div className="mt-1 flex items-center gap-2">
          <SessionTypeBadge type={session.sessionType} subtype={session.runSubtype} />
          <StatusBadge status={session.status} />
        </div>
      </div>
      <div className="shrink-0 text-right text-sm font-medium tabular-nums text-text-muted">
        {session.plannedDistanceMeters ? <p>{formatDistanceKm(session.plannedDistanceMeters)}</p> : null}
        {session.plannedDurationSeconds ? <p>{formatDuration(session.plannedDurationSeconds)}</p> : null}
      </div>
    </Link>
  );
}
