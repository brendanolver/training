"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { deleteAllDataAction } from "@/lib/actions/settings";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/Field";

export function DeleteAccountSection() {
  const router = useRouter();
  const [confirmText, setConfirmText] = useState("");
  const [pending, setPending] = useState(false);

  return (
    <div className="rounded-2xl border border-danger/30 bg-danger-soft p-4">
      <p className="font-medium text-danger">Delete account and all data</p>
      <p className="mt-1 text-sm text-text-muted">
        Permanently deletes your account, every program, session, and workout log. This cannot be undone.
      </p>
      <div className="mt-3">
        <TextField
          label='Type "DELETE" to confirm'
          name="confirmDelete"
          value={confirmText}
          onChange={(e) => setConfirmText(e.target.value)}
        />
      </div>
      <Button
        type="button"
        variant="danger"
        className="mt-3"
        disabled={confirmText !== "DELETE" || pending}
        onClick={async () => {
          setPending(true);
          await deleteAllDataAction();
          router.push("/login");
        }}
      >
        {pending ? "Deleting…" : "Permanently delete everything"}
      </Button>
    </div>
  );
}
