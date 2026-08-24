import { requireUserId } from "@/lib/session";
import { getAvailableTemplates } from "@/lib/queries/programs";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { ProgramWizard } from "@/components/programs/ProgramWizard";
import Link from "next/link";
import { ArrowLeftIcon } from "@/components/ui/icons";

export default async function NewProgramPage({
  searchParams,
}: {
  searchParams: Promise<{ templateId?: string }>;
}) {
  const userId = await requireUserId();
  const { templateId } = await searchParams;

  const [templates, completedPrograms] = await Promise.all([
    getAvailableTemplates(userId),
    db.query.trainingPrograms.findMany({
      where: and(eq(schema.trainingPrograms.userId, userId), eq(schema.trainingPrograms.status, "completed")),
    }),
  ]);

  return (
    <div className="flex flex-col gap-4 pb-8">
      <Link href="/programs" className="inline-flex items-center gap-1.5 text-sm text-text-muted hover:text-text">
        <ArrowLeftIcon width={18} height={18} />
        Back to programs
      </Link>
      <h1 className="text-2xl font-semibold">New program</h1>
      <ProgramWizard
        templates={templates.map((t) => ({ id: t.id, name: t.name, description: t.description, programType: t.programType, isSystem: t.isSystem }))}
        completedPrograms={completedPrograms.map((p) => ({ id: p.id, name: p.name }))}
        defaultTemplateId={templateId}
      />
    </div>
  );
}
