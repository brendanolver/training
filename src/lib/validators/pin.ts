import { z } from "zod";

export const pinSchema = z
  .string()
  .regex(/^\d{4}$/, "Enter a 4-digit PIN");
