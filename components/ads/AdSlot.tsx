/**
 * A place an ad could go. It renders nothing.
 *
 * No advertising script is loaded anywhere in this project, and this component
 * is the only thing that would ever place one. It stays inert until
 * NEXT_PUBLIC_ADS_ENABLED is set *and* something is written in the branch below,
 * so a slot can be positioned and reviewed in the layout long before there is
 * anything to fill it — and so turning ads on is one deliberate edit rather than
 * a scattering of them.
 *
 * `suppressed` is how a page says no regardless of the flag: an operational
 * page, a chapter still falling back to English, an error state. Callers pass it
 * from the page's own metadata rather than this guessing from the route.
 */
export const ADS_ENABLED = process.env.NEXT_PUBLIC_ADS_ENABLED === "true";

export type AdPlacement = "after-explanation" | "after-example";

export default function AdSlot({
  placement,
  suppressed = false,
}: {
  placement: AdPlacement;
  suppressed?: boolean;
}) {
  if (!ADS_ENABLED || suppressed) return null;

  // Deliberately empty. The markup for a unit goes here, in one place, with
  // `placement` deciding the size — never inside the editor, the terminal, the
  // waveform view, or the controls that drive them.
  void placement;
  return null;
}
