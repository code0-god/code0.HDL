import { z } from "zod";
import type { ObservationRequest } from "./practice-observation.ts";

export const ExpectedSchema = z.strictObject({
  private: z.literal("CODE0_PRIVATE_EXPECTED_V1"),
  version: z.literal(1),
  revision: z.string(),
  records: z.array(z.strictObject({
    id: z.number().int(),
    values: z.array(z.string()),
    masks: z.array(z.enum(["0", "1"])),
    minimum: z.number().int().nonnegative().optional(),
  })),
  feedback: z.array(z.strictObject({
    id: z.number().int(),
    message: z.string(),
    signals: z.array(z.string()).min(1),
    revealExpected: z.boolean(),
  })),
});

export function compareObservations(request: ObservationRequest, data: unknown) {
  const expected = ExpectedSchema.parse(data);
  if (request.revision !== expected.revision) return { status: 409, body: { error: "stale observation plan" } };
  const sequenceMismatch = () => ({ status: 200, body: {
    passed: false, stdout: request.locale === "ko"
      ? "관찰 순서가 검사 조건과 다릅니다. 준비 신호와 완료 조건을 확인해 주세요."
      : "The observation sequence differs. Check readiness signals and completion conditions.",
    stderr: "", compileStderr: "",
  } });
  if (request.records.length !== expected.records.length) return sequenceMismatch();
  for (let row = 0; row < expected.records.length; row++) {
    const target = expected.records[row];
    const [id, value] = request.records[row];
    const fields = value.split(",");
    if (id !== target.id || fields.length !== target.values.length ||
        fields.some((field, i) => field.length !== target.values[i].length))
      return sequenceMismatch();
  }
  for (let row = 0; row < expected.records.length; row++) {
    const target = expected.records[row];
    const fields = request.records[row][1].split(",");
    const field = fields.findIndex((value, i) => target.masks[i] === "1" && (
      target.minimum === undefined ? value !== target.values[i] :
        !/^[01]+$/.test(value) || BigInt(`0b${value}`) < BigInt(target.minimum)
    ));
    if (field < 0) continue;
    const feedback = expected.feedback.find((item) => item.id === target.id);
    const actual = fields[field];
    const signal = feedback?.signals[field] ?? "";
    // Match the previous first-failure disclosure level, never send the
    // remaining expected trace or values masked out by the original checker.
    const detail = feedback?.revealExpected ? request.locale === "ko"
      ? ` 기대값 ${target.values[field]}, 관찰값 ${actual}.`
      : ` Expected ${target.values[field]}, observed ${actual}.`
      : request.locale === "ko" ? ` 관찰값 ${actual}.` : ` Observed ${actual}.`;
    const heading = request.locale === "ko"
      ? `검사 ${target.id + 1}, 관찰 ${row + 1}의 ${signal} 출력이 다릅니다.${detail}`
      : `Check ${target.id + 1}, observation ${row + 1} (${signal}): output differs.${detail}`;
    const prefix = feedback?.message.split(":")[0] ?? "";
    const reason = feedback && !/%[-+0-9.]*[a-zA-Z]/.test(feedback.message) ? feedback.message :
      !prefix.includes("%") && prefix !== feedback?.message ? prefix : "";
    const stdout = [heading, reason].filter(Boolean).join("\n");
    return { status: 200, body: { passed: false, stdout, stderr: "", compileStderr: "" } };
  }
  return { status: 200, body: { passed: true, stdout: "", stderr: "", compileStderr: "" } };
}
