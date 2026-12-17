import { useEffect, useMemo, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { useCardTap } from "./card-tap";
import { indexLetter, orderIndex, letters, wrap, type IndexCard } from "./robindex-model";
import "./rotary-rolodex.css";

export function RotaryRolodex<T extends IndexCard>({
  cards,
  selected,
  onSelect,
  label,
  indexLabel,
  openLabel,
  onOpen,
  render,
  children,
  professional,
  hideRail = false,
}: {
  cards: readonly T[];
  selected: string | undefined;
  onSelect: (id: string) => void;
  label: string;
  indexLabel: string;
  openLabel: string;
  onOpen: (card: T, element: HTMLDivElement) => void;
  render: (card: T) => ReactNode;
  children?: ReactNode;
  professional?: boolean;
  hideRail?: boolean;
}) {
  const ordered = useMemo(() => orderIndex(cards), [cards]);
  const index = Math.max(
    0,
    ordered.findIndex((card) => card.id === selected),
  );
  const [movingIndex, setMovingIndex] = useState<number>();
  const [angle, setAngle] = useState(0);
  const [fanDirection, setFanDirection] = useState(1);
  const current = ordered[movingIndex ?? index];
  const face = useRef<HTMLDivElement>(null);
  const animation = useRef<number | undefined>(undefined);
  const drag = useRef<{ id: number; x: number; y: number; angle: number } | undefined>(undefined);
  const skippedTap = useRef(false);
  const pressable = current && !("redacted" in current);
  const tap = useCardTap(() => {
    if (pressable && face.current && !skippedTap.current && animation.current === undefined)
      onOpen(current, face.current);
  });

  useEffect(
    () => () => {
      if (animation.current !== undefined) cancelAnimationFrame(animation.current);
    },
    [],
  );

  const turn = (direction: number, from = 0) => {
    if (animation.current !== undefined) return;
    if (ordered.length < 2) {
      setAngle(0);
      return;
    }
    const next = wrap(index + direction, ordered.length);
    setFanDirection(direction);
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setAngle(0);
      onSelect(ordered[next]!.id);
      return;
    }
    const start = performance.now();
    const frame = (now: number) => {
      const progress = Math.min(1, (now - start) / 240);
      if (progress >= 1) {
        animation.current = undefined;
        onSelect(ordered[next]!.id);
        setMovingIndex(undefined);
        setAngle(0);
        return;
      }
      if (progress >= 0.5) setMovingIndex(next);
      setAngle(
        progress < 0.5
          ? from + (direction * 90 - from) * progress * 2
          : -direction * 90 * (2 - progress * 2),
      );
      animation.current = requestAnimationFrame(frame);
    };
    animation.current = requestAnimationFrame(frame);
  };

  const finish = (event: PointerEvent<HTMLDivElement>, cancel = false) => {
    const start = drag.current;
    if (start?.id !== event.pointerId) return;
    drag.current = undefined;
    const delta = start.y - event.clientY;
    if (
      !cancel &&
      skippedTap.current &&
      Math.abs(delta) > 30 &&
      Math.abs(delta) > Math.abs(start.x - event.clientX)
    )
      turn(Math.sign(delta), start.angle);
    else setAngle(0);
  };

  // Cancel animation on search or data refresh so a stale card cannot be restored.
  useEffect(() => {
    if (animation.current !== undefined) cancelAnimationFrame(animation.current);
    animation.current = undefined;
    drag.current = undefined;
    setMovingIndex(undefined);
    setAngle(0);
  }, [ordered]);

  return (
    <div
      className="rotary-rolodex"
      data-rotary-no-rail={hideRail || undefined}
      data-business-card-results={professional || undefined}
      data-rotary-professional={professional || undefined}
    >
      <div
        role="group"
        aria-label={label}
        tabIndex={0}
        className="rotary-wheel"
        data-robindex-letter={current && indexLetter(current)}
        data-rotary-turning={angle !== 0 || undefined}
        onKeyDown={(event) => {
          if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
          event.preventDefault();
          turn(event.key === "ArrowDown" ? 1 : -1);
        }}
        onWheel={(event) => {
          if (event.deltaY) turn(event.deltaY > 0 ? 1 : -1);
        }}
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0 || !current || animation.current !== undefined)
            return;
          skippedTap.current = false;
          drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, angle: 0 };
        }}
        onPointerMove={(event) => {
          const start = drag.current;
          if (start?.id !== event.pointerId) return;
          const delta = start.y - event.clientY;
          if (!skippedTap.current) {
            if (Math.abs(delta) <= 12 || Math.abs(delta) <= Math.abs(start.x - event.clientX))
              return;
            skippedTap.current = true;
            event.currentTarget.setPointerCapture(event.pointerId);
          }
          start.angle = Math.max(-70, Math.min(70, delta * 0.65));
          setFanDirection(Math.sign(delta) || 1);
          setAngle(start.angle);
        }}
        onPointerUp={(event) => finish(event)}
        onPointerCancel={(event) => finish(event, true)}
        onLostPointerCapture={(event) => {
          if (event.target === event.currentTarget) finish(event, true);
        }}
        onDragStart={(event) => event.preventDefault()}
      >
        {current ? (
          <>
            {[2, 1]
              .filter((distance) => ordered.length > distance)
              .map((distance) => {
                const neighbor =
                  ordered[wrap((movingIndex ?? index) + fanDirection * distance, ordered.length)]!;
                return (
                  <div
                    key={neighbor.id}
                    aria-hidden="true"
                    inert
                    data-rotary-neighbor={neighbor.id}
                    className="rotary-neighbor"
                    style={{
                      transform: `translateY(-${distance * 26 + Math.abs(angle) * 0.12}px) scale(${1 - distance * 0.025})`,
                      zIndex: 4 - distance,
                    }}
                  >
                    {render(neighbor)}
                  </div>
                );
              })}
            <div
              className="rotary-pivot"
              style={{ transform: `perspective(850px) rotateX(${angle}deg)` }}
            >
              <div
                key={current.id}
                ref={face}
                {...(pressable ? tap : {})}
                className="rotary-face"
                data-rolodex-card={current.id}
                data-wheel-selected
                aria-label={pressable ? openLabel + " · " + current.name : undefined}
                tabIndex={pressable ? 0 : undefined}
              >
                {render(current)}
              </div>
            </div>
            <span className="sr-only" aria-live="polite">
              {ordered[index]?.name}
            </span>
          </>
        ) : (
          children
        )}
      </div>
      {current && !hideRail && (
        <nav className="rotary-rail" aria-label={indexLabel}>
          {letters.map((letter) => {
            const entry = ordered.find((card) => indexLetter(card) === letter);
            return (
              <button
                type="button"
                key={letter}
                aria-current={letter === indexLetter(current) || undefined}
                disabled={!entry}
                onClick={() => {
                  if (!entry) return;
                  if (animation.current !== undefined) cancelAnimationFrame(animation.current);
                  animation.current = undefined;
                  setMovingIndex(undefined);
                  setAngle(0);
                  onSelect(entry.id);
                }}
              >
                {letter}
              </button>
            );
          })}
        </nav>
      )}
    </div>
  );
}
