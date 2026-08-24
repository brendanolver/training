"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateProgressStatusAction } from "@/lib/actions/programs";

const LABELS: Record<string, string> = {
  on_track: "On track",
  possible: "Possible",
  needs_reassessment: "Needs reassessment",
  completed: "Completed",
};

export function ProgressStatusSelect({ programId, value }: { programId: string; value: string }) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  return (
    <select
      defaultValue={value}
      disabled={pending}
      onChange={(e) =>
        startTransition(async () => {
          await updateProgressStatusAction(programId, e.target.value);
          router.refresh();
        })
      }
      className="h-9 rounded-lg border border-border bg-surface-inset px-2 text-sm disabled:opacity-60"
      aria-label="Program progress status"
    >
      {Object.entries(LABELS).map(([value, label]) => (
        <option key={value} value={value}>
          {label}
        </option>
      ))}
    </select>
  );
}
