"use client";

import { FormEvent, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { TextField } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";

const PIN_PATTERN = "^\\d{4}$";

export function ChangePinForm() {
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccess(false);
    const formData = new FormData(e.currentTarget);
    const currentPassword = String(formData.get("currentPin") ?? "");
    const newPassword = String(formData.get("newPin") ?? "");
    const confirmPin = String(formData.get("confirmPin") ?? "");

    if (!/^\d{4}$/.test(newPassword)) {
      setError("New PIN must be exactly 4 digits.");
      return;
    }
    if (newPassword !== confirmPin) {
      setError("PINs do not match.");
      return;
    }

    setPending(true);
    const { error: changeError } = await authClient.changePassword({
      currentPassword,
      newPassword,
      revokeOtherSessions: true,
    });
    setPending(false);

    if (changeError) {
      setError("Current PIN is incorrect.");
      return;
    }
    setSuccess(true);
    e.currentTarget.reset();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <TextField
        label="Current PIN"
        name="currentPin"
        type="password"
        inputMode="numeric"
        pattern={PIN_PATTERN}
        maxLength={4}
        autoComplete="off"
        required
      />
      <TextField
        label="New PIN"
        name="newPin"
        type="password"
        inputMode="numeric"
        pattern={PIN_PATTERN}
        maxLength={4}
        autoComplete="off"
        required
      />
      <TextField
        label="Confirm new PIN"
        name="confirmPin"
        type="password"
        inputMode="numeric"
        pattern={PIN_PATTERN}
        maxLength={4}
        autoComplete="off"
        required
      />
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
      {success ? <p className="text-sm text-success">PIN updated.</p> : null}
      <Button type="submit" disabled={pending}>
        {pending ? "Updating…" : "Change PIN"}
      </Button>
    </form>
  );
}
