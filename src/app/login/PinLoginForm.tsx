"use client";

import { useRef, useState, useTransition, KeyboardEvent, ClipboardEvent, ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { signInWithPinAction } from "./actions";
import { Button } from "@/components/ui/Button";

export function PinLoginForm({ next }: { next: string }) {
  const router = useRouter();
  const [digits, setDigits] = useState(["", "", "", ""]);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  function submit(pin: string) {
    setError(null);
    startTransition(async () => {
      const result = await signInWithPinAction(pin, next);
      if (result?.error) {
        setError(result.error);
        setDigits(["", "", "", ""]);
        inputRefs.current[0]?.focus();
        return;
      }
      router.refresh();
    });
  }

  function handleChange(index: number, event: ChangeEvent<HTMLInputElement>) {
    const value = event.target.value.replace(/\D/g, "");
    if (!value) {
      const next = [...digits];
      next[index] = "";
      setDigits(next);
      return;
    }

    const next = [...digits];
    next[index] = value[value.length - 1];
    setDigits(next);

    if (index < 3) {
      inputRefs.current[index + 1]?.focus();
    } else if (next.every((d) => d !== "")) {
      submit(next.join(""));
    }
  }

  function handleKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  }

  function handlePaste(event: ClipboardEvent<HTMLInputElement>) {
    const pasted = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, 4);
    if (!pasted) return;
    event.preventDefault();
    const next = ["", "", "", ""];
    for (let i = 0; i < pasted.length; i++) next[i] = pasted[i];
    setDigits(next);
    if (pasted.length === 4) {
      submit(pasted);
    } else {
      inputRefs.current[pasted.length]?.focus();
    }
  }

  return (
    <div className="flex flex-col items-center gap-5">
      <div className="flex gap-3" role="group" aria-label="4-digit PIN">
        {digits.map((digit, i) => (
          <input
            key={i}
            ref={(el) => {
              inputRefs.current[i] = el;
            }}
            type="password"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={1}
            autoFocus={i === 0}
            disabled={pending}
            value={digit}
            onChange={(e) => handleChange(i, e)}
            onKeyDown={(e) => handleKeyDown(i, e)}
            onPaste={handlePaste}
            aria-label={`PIN digit ${i + 1}`}
            className="h-16 w-14 rounded-xl border border-border bg-surface-inset text-center text-2xl font-semibold text-text focus:border-accent focus:outline-none disabled:opacity-50"
          />
        ))}
      </div>

      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : (
        <p className="text-sm text-text-muted">{pending ? "Checking…" : "Enter your 4-digit PIN"}</p>
      )}

      <Button
        type="button"
        variant="secondary"
        size="md"
        disabled={pending || digits.some((d) => !d)}
        onClick={() => submit(digits.join(""))}
      >
        Sign in
      </Button>
    </div>
  );
}
