"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";

export function ConfirmActionButton({
  action,
  confirmMessage,
  children,
  variant = "secondary",
}: {
  action: () => Promise<void>;
  confirmMessage: string;
  children: React.ReactNode;
  variant?: "secondary" | "danger" | "ghost";
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  return (
    <Button
      type="button"
      variant={variant}
      size="md"
      disabled={pending}
      onClick={async () => {
        if (!confirm(confirmMessage)) return;
        setPending(true);
        try {
          await action();
          router.refresh();
        } finally {
          setPending(false);
        }
      }}
    >
      {pending ? "Working…" : children}
    </Button>
  );
}
