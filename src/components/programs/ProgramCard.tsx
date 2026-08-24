import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ConfirmActionButton } from "./ConfirmActionButton";
import { formatDateAu } from "@/lib/units";
import {
  setPrimaryProgramAction,
  archiveProgramAction,
  completeProgramAction,
  duplicateProgramAction,
} from "@/lib/actions/programs";

interface ProgramForCard {
  id: string;
  name: string;
  programType: string;
  status: string;
  isPrimary: boolean;
  startDate: string;
  endDate: string;
  eventGoal?: { name: string; eventDate: string | null } | null;
}

export function ProgramCard({ program }: { program: ProgramForCard }) {
  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Link href={`/programs/${program.id}`} className="font-medium hover:underline">
            {program.name}
          </Link>
          <p className="mt-0.5 text-sm text-text-muted">
            {formatDateAu(program.startDate)} – {formatDateAu(program.endDate)}
          </p>
          {program.eventGoal ? <p className="mt-0.5 text-sm text-text-muted">{program.eventGoal.name}</p> : null}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          {program.isPrimary ? <Badge tone="accent">Primary</Badge> : null}
          <Badge tone="neutral">{program.programType.replace("_", " ")}</Badge>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <Button href={`/programs/${program.id}`} size="md" variant="ghost">
          View
        </Button>
        {program.status === "active" && !program.isPrimary ? (
          <ConfirmActionButton
            action={setPrimaryProgramAction.bind(null, program.id)}
            confirmMessage="Make this the primary active program? This replaces the current primary program."
          >
            Set primary
          </ConfirmActionButton>
        ) : null}
        {program.status !== "completed" ? (
          <ConfirmActionButton
            action={completeProgramAction.bind(null, program.id)}
            confirmMessage="Mark this program as completed?"
          >
            Mark completed
          </ConfirmActionButton>
        ) : null}
        {program.status !== "archived" ? (
          <ConfirmActionButton
            action={archiveProgramAction.bind(null, program.id)}
            confirmMessage="Archive this program? It will move out of your active/upcoming lists."
            variant="ghost"
          >
            Archive
          </ConfirmActionButton>
        ) : null}
        <ConfirmActionButton
          action={duplicateProgramAction.bind(null, program.id)}
          confirmMessage="Duplicate this program starting today?"
          variant="ghost"
        >
          Duplicate
        </ConfirmActionButton>
      </div>
    </Card>
  );
}
