export function SolvedMarker({ solved, label, reserve = false }: { solved: boolean; label: string; reserve?: boolean }) {
  if (!solved && !reserve) return null;
  return (
    <span
      aria-hidden={solved ? undefined : true}
      className={`inline-flex shrink-0 items-center gap-1 font-mono text-[11px] text-accent ${solved ? "" : "invisible"}`}
    >
      <svg
        viewBox="0 0 16 16"
        aria-hidden="true"
        className="h-3.5 w-3.5 shrink-0"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M3.5 8.5l3 3 6-7" />
      </svg>
      <span>{label}</span>
    </span>
  );
}
