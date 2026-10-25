"use client";

import type { Locale } from "@/lib/i18n";
import type { LabBackend } from "@/lib/lab/execution";
import { EXECUTION_COPY } from "./copy";

export function ExecutionBackendSelect({
  locale,
  value,
  onChange,
  disabled,
}: Readonly<{
  locale: Locale;
  value: LabBackend;
  onChange: (backend: LabBackend) => void;
  disabled: boolean;
}>) {
  const copy = EXECUTION_COPY[locale];
  return (
    <select
      data-execution-backend
      aria-label={copy.backendLabel}
      value={value}
      disabled={disabled}
      onChange={(event) => {
        const next = event.currentTarget.value;
        if (next === "browser" || next === "server") onChange(next);
      }}
      className="min-w-0 rounded-md border border-[#2b3138] bg-[#181d24] px-2 py-1 font-mono text-sm text-[#d5dae1] [color-scheme:dark] transition-colors hover:border-[#3f4956] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00ADB5] disabled:opacity-60"
    >
      <option value="browser">{copy.backend.browser}</option>
      <option value="server">{copy.backend.server}</option>
    </select>
  );
}
