import { mkdirSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

export function writeWatchdogReceipt(receipt, result) {
  if (!receipt) return;
  mkdirSync(dirname(receipt), { recursive: true });
  const temporary = `${receipt}.${process.pid}.tmp`;
  writeFileSync(temporary, JSON.stringify(result));
  renameSync(temporary, receipt);
}
