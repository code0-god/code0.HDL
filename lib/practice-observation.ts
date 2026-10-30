import { z } from "zod";
import { LANGUAGES, LOCALES } from "./i18n.ts";

export const ObservationPlanSchema = z.strictObject({
  version: z.literal(1),
  revision: z.string().regex(/^[a-f0-9]{64}$/),
  language: z.enum(LANGUAGES),
  top: z.string().regex(/^[A-Za-z_]\w*$/),
  command: z.string().min(1),
  files: z.array(z.strictObject({ name: z.string(), content: z.string() })).min(1).max(8),
});
export type ObservationPlan = z.infer<typeof ObservationPlanSchema>;

export const ObservationRequestSchema = z.strictObject({
  version: z.literal(1),
  revision: z.string().regex(/^[a-f0-9]{64}$/),
  language: z.enum(LANGUAGES),
  locale: z.enum(LOCALES).default("en"),
  problemId: z.string().regex(/^[a-z0-9-]+\/[a-z0-9-]+$/),
  complete: z.literal(true),
  records: z.array(z.tuple([
    z.number().int().min(0).max(1023),
    z.string().min(1).max(1024).regex(/^[01xz]+(?:,[01xz]+)*$/),
  ])).min(1).max(20_000),
});
export type ObservationRequest = z.infer<typeof ObservationRequestSchema>;

/** Ignore compiler chatter; never accept an incomplete or duplicated trace. */
export function observationsFromOutput(stdout: string): readonly [number, string][] | null {
  const lines = stdout.split(/\r?\n/);
  if (lines.filter((line) => line === "O1 END").length !== 1 ||
      lines.some((line) => line.startsWith("O1 ABORT"))) return null;
  const records: [number, string][] = [];
  let ended = false;
  for (const line of lines) {
    if (line === "O1 END") { ended = true; continue; }
    if (!line.startsWith("O1 ")) continue;
    const match = /^O1 ([0-9]+) ([01xz]+(?:,[01xz]+)*)$/.exec(line);
    if (ended || !match) return null;
    records.push([Number(match[1]), match[2]]);
  }
  return records.length ? records : null;
}
