"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

export function LogoutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  return (
    <button
      type="button"
      disabled={loading}
      onClick={async () => {
        setLoading(true);
        await authClient.signOut();
        router.push("/login");
        router.refresh();
      }}
      className="mt-4 flex h-11 items-center justify-center rounded-xl border border-border text-sm font-medium text-text-muted transition-standard hover:border-text-muted hover:text-text disabled:opacity-50"
    >
      {loading ? "Signing out…" : "Log out"}
    </button>
  );
}
