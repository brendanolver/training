import { requireUserId } from "@/lib/session";
import { getUserWithPreferences } from "@/lib/queries/settings";
import { Card } from "@/components/ui/Card";
import { PreferencesForm } from "@/components/settings/PreferencesForm";
import { ChangePinForm } from "@/components/settings/ChangePinForm";
import { DeleteAccountSection } from "@/components/settings/DeleteAccountSection";
import { LogoutButton } from "@/components/nav/LogoutButton";

function SectionCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-3 text-sm font-medium uppercase tracking-wide text-text-muted">{title}</h2>
      <Card>{children}</Card>
    </section>
  );
}

export default async function SettingsPage() {
  const userId = await requireUserId();
  const { user, preferences } = await getUserWithPreferences(userId);

  return (
    <div className="flex flex-col gap-6 pb-8">
      <h1 className="text-2xl font-semibold">Settings</h1>

      <SectionCard title="Profile">
        <p className="font-medium">{user?.name}</p>
        <p className="text-sm text-text-muted">{user?.email}</p>
      </SectionCard>

      <SectionCard title="Preferences">
        <PreferencesForm
          preferences={{
            timezone: preferences?.timezone ?? "Australia/Melbourne",
            distanceUnit: preferences?.distanceUnit ?? "km",
            paceFormat: preferences?.paceFormat ?? "min_per_km",
            defaultTreadmillInclinePercent: preferences?.defaultTreadmillInclinePercent ?? "1.0",
            preferredTrainingDays: preferences?.preferredTrainingDays ?? [],
            preferredRestDays: preferences?.preferredRestDays ?? [],
            availableEquipment: preferences?.availableEquipment ?? [],
          }}
        />
      </SectionCard>

      <SectionCard title="Security">
        <ChangePinForm />
      </SectionCard>

      <SectionCard title="Integrations">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-medium">Strava</p>
            <p className="text-sm text-text-muted">Automated workout imports — coming later.</p>
          </div>
          <span className="rounded-full border border-border px-3 py-1 text-xs text-text-muted">Coming later</span>
        </div>
      </SectionCard>

      <SectionCard title="Data export">
        <p className="mb-3 text-sm text-text-muted">
          Download your training data — the coach summary is a single readable file with your goal, progress
          metrics, and full planned-vs-actual session history, meant for pasting into ChatGPT or another AI for
          feedback.
        </p>
        <div className="flex flex-wrap gap-3">
          <a
            href="/api/export?format=markdown"
            className="inline-flex h-11 items-center justify-center rounded-xl border border-accent/40 bg-surface-inset px-4 text-sm font-medium text-accent transition-standard hover:border-accent"
          >
            Coach summary (.md)
          </a>
          <a
            href="/api/export?format=json"
            className="inline-flex h-11 items-center justify-center rounded-xl border border-border bg-surface-inset px-4 text-sm font-medium text-text transition-standard hover:border-text-muted"
          >
            Export JSON
          </a>
          <a
            href="/api/export?format=csv"
            className="inline-flex h-11 items-center justify-center rounded-xl border border-border bg-surface-inset px-4 text-sm font-medium text-text transition-standard hover:border-text-muted"
          >
            Export CSV
          </a>
        </div>
      </SectionCard>

      <div className="md:hidden">
        <LogoutButton />
      </div>

      <SectionCard title="Danger zone">
        <DeleteAccountSection />
      </SectionCard>
    </div>
  );
}
