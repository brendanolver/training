"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { deleteSessionAction } from "@/lib/actions/sessions";

export function DeleteSessionButton({ sessionId }: { sessionId: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  return (
    <Button
      type="button"
      variant="danger"
      disabled={pending}
      onClick={async () => {
        if (!confirm("Delete this session? This cannot be undone.")) return;
        setPending(true);
        await deleteSessionAction(sessionId);
        router.push("/plan");
      }}
    >
      {pending ? "Deleting…" : "Delete"}
    </Button>
  );
}
