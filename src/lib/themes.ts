export type ThemeId = "prime" | "power" | "redrobin" | "air" | "camo" | "pinkcamo" | "winter";

export interface ThemeDef {
  id: ThemeId;
  name: string;
  desc: { en: string; es: string };
  swatch: string[];
  premium?: boolean;
  seasonal?: boolean;
}

export const THEMES: ThemeDef[] = [
  {
    id: "prime",
    name: "Prime",
    desc: { en: "Navy & gold", es: "Azul marino y oro" },
    swatch: ["#1b2a4a", "#d8b45a", "#f7f3e8"],
  },
  {
    id: "power",
    name: "Power",
    desc: { en: "Neon pink, carbon fiber", es: "Rosa neón, fibra de carbono" },
    swatch: ["#0b0b0b", "#ff3fa4", "#ffffff"],
  },
  {
    id: "redrobin",
    name: "Red Robin",
    desc: { en: "Red, ivory, brushed gold", es: "Rojo, marfil, oro cepillado" },
    swatch: ["#b3202a", "#f6f0e2", "#c9a24a"],
  },
  {
    id: "air",
    name: "Air",
    desc: { en: "Sky blue & cream", es: "Celeste y crema" },
    swatch: ["#9fd0ee", "#fbf6e9", "#2f7fb5"],
  },
  {
    id: "camo",
    name: "Camo",
    premium: true,
    desc: { en: "Hunting camo", es: "Camuflaje de caza" },
    swatch: ["#4b5a2e", "#6b4a2b", "#e8e0c8"],
  },
  {
    id: "pinkcamo",
    name: "Pink Camo",
    premium: true,
    desc: { en: "Pink hunter camo", es: "Camuflaje rosa" },
    swatch: ["#f4b6cf", "#6b4a2b", "#d63c7f"],
  },
  {
    id: "winter",
    name: "Winter Robin",
    desc: { en: "Seasonal premium · Nov–Jan", es: "Premium de temporada · nov–ene" },
    swatch: ["#C41E3A", "#165B33", "#FFF5DF", "#D8AC62"],
    premium: true,
    seasonal: true,
  },
];

export const PREMIUM_DEMO_PRICE = "$5.99";

/** Winter Robin season: November, December, January (local calendar month, 0-based). */
export function isWinterSeason(month0: number): boolean {
  return month0 === 10 || month0 === 11 || month0 === 0;
}

/** Themes shown in the picker for the given month. */
export function pickerThemes(month0: number): ThemeDef[] {
  return THEMES.filter((t) => !t.seasonal || isWinterSeason(month0));
}

/** Theme actually displayed. Stored selection is never modified here. */
export function effectiveTheme(stored: ThemeId, month0: number, premiumUnlocked: boolean): ThemeId {
  if (stored === "winter" && (!isWinterSeason(month0) || !premiumUnlocked)) return "prime";
  if ((stored === "camo" || stored === "pinkcamo") && !premiumUnlocked) return "prime";
  return stored;
}
