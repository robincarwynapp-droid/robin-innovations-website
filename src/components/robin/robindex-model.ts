// Pure presentation model. No network calls or mutations.
export const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
export type IndexCard = {
  id: string;
  name: string;
  business?: string | undefined;
  sortName?: string | undefined;
};
export const wrap = (n: number, length: number) => (length ? ((n % length) + length) % length : 0);
export function indexName(card: IndexCard) {
  return (
    card.sortName?.trim() || card.business?.trim() || card.name.trim().split(/\s+/).pop() || ""
  );
}
export function indexLetter(card: IndexCard) {
  return (
    indexName(card)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toUpperCase()
      .match(/[A-Z]/)?.[0] ?? "A"
  );
}
export function orderIndex<T extends IndexCard>(cards: readonly T[]) {
  return [...cards].sort(
    (a, b) =>
      indexName(a).localeCompare(indexName(b), undefined, { sensitivity: "base" }) ||
      a.name.localeCompare(b.name) ||
      a.id.localeCompare(b.id),
  );
}
