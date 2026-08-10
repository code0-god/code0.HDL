import { useRef, type KeyboardEvent, type PointerEvent } from "react";
import { resizeHeight, type ResizeDirection } from "./resize-model";

const KEYBOARD_STEP = 24;

export function HeightResizeHandle({
  value,
  min,
  max,
  direction,
  label,
  controls,
  name,
  onChange,
}: {
  value: number;
  min: number;
  max: number;
  direction: ResizeDirection;
  label: string;
  controls: string;
  name: string;
  onChange: (height: number) => void;
}) {
  const drag = useRef<{ pointerId: number; startY: number; startValue: number } | null>(null);

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    drag.current = {
      pointerId: event.pointerId,
      startY: event.clientY,
      startValue: value,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.pointerId !== event.pointerId) return;
    onChange(resizeHeight(
      drag.current.startValue,
      event.clientY - drag.current.startY,
      min,
      max,
      direction,
    ));
  }

  function stopDragging(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.pointerId !== event.pointerId) return;
    drag.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    let next: number | null = null;
    switch (event.key) {
      case "ArrowUp":
        next = resizeHeight(value, -KEYBOARD_STEP, min, max, direction);
        break;
      case "ArrowDown":
        next = resizeHeight(value, KEYBOARD_STEP, min, max, direction);
        break;
      case "Home":
        next = min;
        break;
      case "End":
        next = max;
        break;
      default:
        return;
    }
    event.preventDefault();
    onChange(next);
  }

  return (
    <div
      role="separator"
      aria-label={label}
      aria-controls={controls}
      aria-orientation="horizontal"
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={Math.round(value)}
      tabIndex={0}
      data-height-resize={name}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={stopDragging}
      onPointerCancel={stopDragging}
      onKeyDown={handleKeyDown}
      className="group flex h-3 shrink-0 touch-none cursor-row-resize items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#00ADB5]"
    >
      <span aria-hidden className="h-0.5 w-10 rounded-full bg-[#46515e] transition-colors group-hover:bg-[#00ADB5] group-focus-visible:bg-[#00ADB5]" />
    </div>
  );
}
