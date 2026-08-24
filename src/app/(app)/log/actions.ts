"use server";

import { redirect } from "next/navigation";
import { createWorkoutLogAction, updateWorkoutLogAction, deleteWorkoutLogAction } from "@/lib/actions/workouts";

export type LogFormState = { error?: string };

export async function submitWorkoutLog(_prevState: LogFormState, formData: FormData): Promise<LogFormState> {
  const logId = formData.get("logId");
  try {
    if (typeof logId === "string" && logId) {
      await updateWorkoutLogAction(logId, formData);
    } else {
      await createWorkoutLogAction(formData);
    }
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Could not save workout" };
  }
  redirect("/today");
}

export async function deleteWorkoutLog(logId: string) {
  await deleteWorkoutLogAction(logId);
  redirect("/today");
}
