"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { saveAsTemplateAction } from "@/lib/actions/programs";
import { Button } from "@/components/ui/Button";

export function SaveAsTemplateForm({ programId, defaultName }: { programId: string; defaultName: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(`${defaultName} template`);
  const [pending, setPending] = useState(false);

  if (!open) {
    return (
      <Button type="button" variant="ghost" size="md" onClick={() => setOpen(true)}>
        Save as template
      </Button>
    );
  }

  return (
    <form
      className="flex items-center gap-2"
      onSubmit={async (e) => {
        e.preventDefault();
        setPending(true);
        await saveAsTemplateAction(programId, name);
        setPending(false);
        setOpen(false);
        router.refresh();
      }}
    >
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="h-9 rounded-lg border border-border bg-surface-inset px-2 text-sm"
        aria-label="Template name"
      />
      <Button type="submit" size="md" disabled={pending}>
        {pending ? "Saving…" : "Save"}
      </Button>
    </form>
  );
}
