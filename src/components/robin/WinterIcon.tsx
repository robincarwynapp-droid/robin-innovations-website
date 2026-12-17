import type { ReactNode } from "react";

export type WinterMotif =
  | "wreath"
  | "presents"
  | "rudolph"
  | "elf"
  | "advent"
  | "clipboard"
  | "envelope"
  | "workshopboard"
  | "bell";

/** Seasonal artwork inherits the Winter Robin palette, never the active page colors. */
export function WinterIcon({
  motif,
  className = "size-10",
}: {
  motif: WinterMotif;
  className?: string;
}) {
  let art: ReactNode;
  switch (motif) {
    case "wreath":
      art = (
        <>
          <circle
            cx="32"
            cy="32"
            r="21"
            className="winter-art-green"
            strokeWidth="12"
            fill="none"
          />
          {Array.from({ length: 12 }, (_, i) => (
            <ellipse
              key={i}
              cx="32"
              cy="11"
              rx="4"
              ry="7"
              transform={`rotate(${i * 30} 32 32)`}
              className="winter-art-leaf"
            />
          ))}
          <g className="winter-art-red">
            <circle cx="14" cy="25" r="3" />
            <circle cx="49" cy="25" r="3" />
            <circle cx="16" cy="43" r="3" />
            <circle cx="48" cy="43" r="3" />
            <path d="M32 12 19 5v15l13-5 13 5V5Z" />
            <path d="m29 14-7 13 9-3 1-9 1 9 9 3-7-13Z" />
          </g>
          <circle cx="32" cy="13" r="4" className="winter-art-gold" />
        </>
      );
      break;
    case "presents":
      art = (
        <>
          <rect x="5" y="30" width="28" height="28" rx="3" className="winter-art-red" />
          <rect x="3" y="27" width="32" height="9" rx="2" className="winter-art-red" />
          <path d="M17 28h5v30h-5Z" className="winter-art-gold" />
          <path d="M20 27c-17-1-13-17-4-10l4 10c15-3 15-16 7-11Z" className="winter-art-gold" />
          <rect x="33" y="20" width="26" height="38" rx="3" className="winter-art-green" />
          <rect x="31" y="18" width="30" height="9" rx="2" className="winter-art-leaf" />
          <path d="M43 18h6v40h-6Z" className="winter-art-cream" />
          <path d="M46 18C27 18 31 1 40 8l6 10c17-1 17-18 7-11Z" className="winter-art-gold" />
        </>
      );
      break;
    case "rudolph":
      art = (
        <>
          <g
            className="winter-art-gold"
            fill="none"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M22 27 15 16V4m0 10-8-5m8 11 8-10M42 27l7-11V4m0 10 8-5m-8 11-8-10" />
          </g>
          <path d="M20 27C5 15 4 36 20 38m24-11c15-12 16 9 0 11" className="winter-art-gold" />
          <path d="M19 30c0-15 26-15 26 0l3 13c3 22-35 22-32 0Z" className="winter-art-gold" />
          <ellipse cx="32" cy="48" rx="14" ry="10" className="winter-art-cream" />
          <g className="winter-art-ink">
            <ellipse cx="24" cy="34" rx="2.5" ry="3.5" />
            <ellipse cx="40" cy="34" rx="2.5" ry="3.5" />
            <path d="M27 54q5 5 10 0" fill="none" strokeWidth="2" strokeLinecap="round" />
          </g>
          <ellipse cx="32" cy="44" rx="8" ry="6" className="winter-art-red" />
          <ellipse cx="29" cy="42" rx="2" ry="1.5" className="winter-art-cream" />
        </>
      );
      break;
    case "elf":
      art = (
        <>
          <path d="m17 34-12-5 5 14 10 2m27-11 12-5-5 14-10 2" className="winter-art-cream" />
          <ellipse cx="32" cy="38" rx="17" ry="20" className="winter-art-cream" />
          <path d="M14 28C18 10 36 0 48 8L38 9l12 19Z" className="winter-art-green" />
          <path d="M13 26h38v8H13Z" className="winter-art-red" />
          <circle cx="48" cy="8" r="5" className="winter-art-gold" />
          <g className="winter-art-ink">
            <circle cx="25" cy="39" r="2" />
            <circle cx="39" cy="39" r="2" />
            <path d="M25 48q7 8 14 0" fill="none" strokeWidth="2" strokeLinecap="round" />
          </g>
          <g className="winter-art-red">
            <circle cx="20" cy="46" r="3" />
            <circle cx="44" cy="46" r="3" />
          </g>
          <path d="m16 55 9-6 7 9 7-9 9 6-4 7H20Z" className="winter-art-green" />
          <circle cx="32" cy="59" r="2" className="winter-art-gold" />
        </>
      );
      break;
    case "advent":
      art = (
        <>
          <rect x="7" y="9" width="50" height="50" rx="4" className="winter-art-red" />
          <path d="M7 18h50v38a3 3 0 0 1-3 3H10a3 3 0 0 1-3-3Z" className="winter-art-green" />
          <g className="winter-art-gold" strokeWidth="3" strokeLinecap="round">
            <path d="M19 5v10m26-10v10" />
          </g>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <rect
              key={i}
              x={13 + (i % 3) * 14}
              y={23 + Math.floor(i / 3) * 16}
              width="10"
              height="12"
              rx="1"
              className="winter-art-cream"
            />
          ))}
          <g className="winter-art-red" fill="none" strokeWidth="1.5" strokeLinecap="round">
            <path d="M17 26v6m11-6h5l-5 6h5m9-6h5l-3 3 3 3h-5M16 42v3h5m-2-3v6m10-6h5v3h-5v3h5" />
          </g>
          <path
            d="m46 41 1.2 2.5 2.8.4-2 2 .5 2.8-2.5-1.3-2.5 1.3.5-2.8-2-2 2.8-.4Z"
            className="winter-art-gold"
          />
        </>
      );
      break;
    case "clipboard":
      art = (
        <>
          <rect x="11" y="9" width="42" height="50" rx="5" className="winter-art-green" />
          <rect x="16" y="15" width="32" height="38" rx="2" className="winter-art-cream" />
          <rect x="24" y="5" width="16" height="12" rx="3" className="winter-art-gold" />
          <circle cx="32" cy="9" r="2" className="winter-art-cream" />
          <g
            className="winter-art-green"
            fill="none"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m21 26 3 3 5-6m-8 15 3 3 5-6m6-8h8m-8 12h8" />
          </g>
          <path d="m46 43-8 6 10 3 5 9 3-10 7-6-11 1Z" className="winter-art-red" />
          <path d="m52 46-2 8m-5-4 9-2" className="winter-art-gold" fill="none" strokeWidth="2" />
          <path d="m9 11-6 5 7 1 2 7 3-8 7-4-9 1Z" className="winter-art-red" />
        </>
      );
      break;
    case "envelope":
      art = (
        <>
          <rect x="12" y="7" width="37" height="37" rx="3" className="winter-art-cream" />
          <g className="winter-art-gold" fill="none" strokeWidth="2" strokeLinecap="round">
            <path d="M20 18h17m-17 6h23m-23 6h14" />
          </g>
          <path
            d="M5 26 32 45 59 26v30a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3Z"
            className="winter-art-red"
          />
          <path
            d="m5 26 27 19 27-19M5 57l19-19m35 19L40 38"
            className="winter-art-gold"
            fill="none"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="32" cy="44" r="7" className="winter-art-gold" />
          <path
            d="m32 39 1.4 3 3.3.5-2.4 2.3.6 3.2-2.9-1.5-2.9 1.5.6-3.2-2.4-2.3 3.3-.5Z"
            className="winter-art-green"
          />
          <path
            d="M45 10q0-10 11-7-2 9-11 7m-1 0Q33 10 36 0q9 1 8 10"
            className="winter-art-leaf"
          />
          <g className="winter-art-red">
            <circle cx="44" cy="11" r="3" />
            <circle cx="49" cy="12" r="3" />
          </g>
        </>
      );
      break;
    case "workshopboard":
      art = (
        <>
          <path
            d="M18 59V44m28 15V44"
            className="winter-art-green"
            fill="none"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <rect x="4" y="11" width="56" height="38" rx="4" className="winter-art-gold" />
          <rect x="8" y="15" width="48" height="30" rx="2" className="winter-art-green" />
          <rect x="14" y="21" width="14" height="18" rx="1" className="winter-art-cream" />
          <rect
            x="34"
            y="21"
            width="15"
            height="18"
            rx="1"
            className="winter-art-cream"
            transform="rotate(8 42 30)"
          />
          <g className="winter-art-red" fill="none" strokeWidth="2" strokeLinecap="round">
            <path d="M18 27h6m-6 5h6m14-4 7 1m-7 4 6 1" />
          </g>
          <circle cx="21" cy="21" r="2" className="winter-art-gold" />
          <circle cx="42" cy="21" r="2" className="winter-art-gold" />
          <path
            d="M5 12q12-14 27-3 14-11 27 3"
            className="winter-art-leaf"
            fill="none"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <g className="winter-art-red">
            <circle cx="14" cy="9" r="3" />
            <circle cx="49" cy="9" r="3" />
            <path d="m32 6-8-5v12l8-4 8 4V1Z" />
          </g>
          <circle cx="32" cy="7" r="3" className="winter-art-gold" />
        </>
      );
      break;
    case "bell":
      art = (
        <>
          <circle cx="32" cy="49" r="8" className="winter-art-gold" />
          <path
            d="M15 43c6-5 4-12 6-20 2-13 20-13 22 0 2 8 0 15 6 20l5 6H10Z"
            className="winter-art-gold"
          />
          <path
            d="M27 22q-5 7-4 14"
            stroke="#FFF5DF"
            fill="none"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <path d="M11 47h42v5H11Z" className="winter-art-red" />
          <path d="M32 13 17 4v15l15-4 15 4V4Z" className="winter-art-red" />
          <path d="m29 15-8 13 10-3 1-10 2 10 10 3-9-13Z" className="winter-art-red" />
          <circle cx="32" cy="14" r="5" className="winter-art-green" />
          <g className="winter-art-gold" fill="none" strokeWidth="2" strokeLinecap="round">
            <path d="m7 24-4-3m54 3 4-3M7 34H2m55 0h5" />
          </g>
        </>
      );
  }
  return (
    <svg
      viewBox="0 0 64 64"
      data-winter-motif={motif}
      className={`winter-icon shrink-0 ${className}`}
      aria-hidden="true"
      focusable="false"
    >
      {art}
    </svg>
  );
}
