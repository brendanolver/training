import { requireUserId } from "@/lib/session";
import { getProgramsGrouped, getAvailableTemplates } from "@/lib/queries/programs";
import { ProgramCard } from "@/components/programs/ProgramCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-3 text-sm font-medium uppercase tracking-wide text-text-muted">{title}</h2>
      {children}
    </section>
  );
}

export default async function ProgramsPage() {
  const userId = await requireUserId();
  const [{ active, upcoming, completed, archived }, templates] = await Promise.all([
    getProgramsGrouped(userId),
    getAvailableTemplates(userId),
  ]);

  const hasAny = active.length + upcoming.length + completed.length + archived.length > 0;

  return (
    <div className="flex flex-col gap-6 pb-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Programs</h1>
        <Button href="/programs/new" size="md">
          + New program
        </Button>
      </div>

      {!hasAny ? (
        <EmptyState
          title="No programs yet"
          description="Start with the Melbourne Half Marathon template or a blank program."
          action={<Button href="/programs/new">Create a program</Button>}
        />
      ) : (
        <>
          <Section title="Active">
            {active.length === 0 ? (
              <p className="text-sm text-text-muted">No active programs.</p>
            ) : (
              <div className="flex flex-col gap-3">
                {active.map((p) => (
                  <ProgramCard key={p.id} program={p} />
                ))}
              </div>
            )}
          </Section>

          {upcoming.length > 0 ? (
            <Section title="Upcoming">
              <div className="flex flex-col gap-3">
                {upcoming.map((p) => (
                  <ProgramCard key={p.id} program={p} />
                ))}
              </div>
            </Section>
          ) : null}

          {completed.length > 0 ? (
            <Section title="Completed">
              <div className="flex flex-col gap-3">
                {completed.map((p) => (
                  <ProgramCard key={p.id} program={p} />
                ))}
              </div>
            </Section>
          ) : null}

          {archived.length > 0 ? (
            <Section title="Archived">
              <div className="flex flex-col gap-3">
                {archived.map((p) => (
                  <ProgramCard key={p.id} program={p} />
                ))}
              </div>
            </Section>
          ) : null}
        </>
      )}

      <Section title="Templates">
        <div className="flex flex-col gap-3">
          {templates.map((t) => (
            <Card key={t.id} className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-medium">{t.name}</p>
                {t.description ? <p className="mt-0.5 text-sm text-text-muted">{t.description}</p> : null}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {t.isSystem ? <Badge tone="neutral">System</Badge> : <Badge tone="accent">Yours</Badge>}
                <Button href={`/programs/new?templateId=${t.id}`} size="md" variant="secondary">
                  Use
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </Section>
    </div>
  );
}
