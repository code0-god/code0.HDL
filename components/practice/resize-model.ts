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
