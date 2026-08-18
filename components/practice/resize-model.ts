export type ResizeDirection = "down" | "up";

export function resizeHeight(
  startHeight: number,
  movementY: number,
  minHeight: number,
  maxHeight: number,
  direction: ResizeDirection,
): number {
  const signedMovement = direction === "down" ? movementY : -movementY;
  return Math.min(maxHeight, Math.max(minHeight, startHeight + signedMovement));
}

export function resizeSplitPercent(
  startPercent: number,
  movementX: number,
  containerWidth: number,
  minPercent: number,
  maxPercent: number,
): number {
  if (containerWidth <= 0) return startPercent;
  const next = startPercent + (movementX / containerWidth) * 100;
  return Math.min(maxPercent, Math.max(minPercent, next));
}
