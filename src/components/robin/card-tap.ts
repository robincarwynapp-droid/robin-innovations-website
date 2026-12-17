import { useRef, type PointerEvent } from "react";

function cardBackground(target: EventTarget | null) {
  return target instanceof Element && !target.closest("button,a,input,select,textarea,summary");
}

function suppressCompatibilityClick(x: number, y: number) {
  const listener = (event: MouseEvent) => {
    if (event.detail === 0 || Math.hypot(event.clientX - x, event.clientY - y) > 28) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    document.removeEventListener("click", listener, true);
  };
  document.addEventListener("click", listener, true);
  // On iOS the compatibility click can arrive after the new collection or route
  // is already rendered. Only absorb the click at the recognized tap.
  window.setTimeout(() => document.removeEventListener("click", listener, true), 360);
}

export function useCardTap(toggle: () => void) {
  const pointerType = useRef("");
  const start = useRef<{ id: number; x: number; y: number } | undefined>(undefined);
  const last = useRef<{ at: number; x: number; y: number } | undefined>(undefined);
  return {
    onPointerDown(event: PointerEvent<HTMLDivElement>) {
      pointerType.current = event.pointerType;
      start.current =
        event.pointerType === "touch" && cardBackground(event.target)
          ? { id: event.pointerId, x: event.clientX, y: event.clientY }
          : undefined;
      if (!cardBackground(event.target)) last.current = undefined;
    },
    onPointerCancel() {
      start.current = undefined;
      last.current = undefined;
    },
    onPointerUp(event: PointerEvent<HTMLDivElement>) {
      const first = start.current;
      start.current = undefined;
      if (
        !first ||
        event.pointerId !== first.id ||
        !cardBackground(event.target) ||
        Math.hypot(event.clientX - first.x, event.clientY - first.y) > 14
      )
        return;
      const at = performance.now();
      const previous = last.current;
      if (
        previous &&
        at - previous.at <= 420 &&
        Math.hypot(event.clientX - previous.x, event.clientY - previous.y) <= 28
      ) {
        last.current = undefined;
        suppressCompatibilityClick(event.clientX, event.clientY);
        toggle();
      } else last.current = { at, x: event.clientX, y: event.clientY };
    },
    onDoubleClick(event: React.MouseEvent<HTMLDivElement>) {
      // A touch double-tap can dispatch a compatibility dblclick after the
      // card has moved into or out of the foreground.
      if (cardBackground(event.target) && pointerType.current === "mouse") toggle();
    },
    onKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
      if (event.currentTarget === event.target && (event.key === "Enter" || event.key === " ")) {
        event.preventDefault();
        toggle();
      }
    },
  };
}
