import { z } from "zod";

/** HTML <select> "unselected" options submit as "" — treat that as absent, not invalid. */
export const optionalEnum = <T extends readonly [string, ...string[]]>(values: T) =>
  z
    .union([z.enum(values), z.literal("")])
    .optional()
    .nullable()
    .transform((v) => (v === "" || v == null ? undefined : v));
