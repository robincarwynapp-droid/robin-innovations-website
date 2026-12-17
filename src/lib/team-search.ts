import type { Member } from "./store";

const normalized = (value: string) =>
  value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();

/** A nickname is an additional way to find a person, rather than a replacement for their name. */
export function matchesTeamMember(
  member: Pick<Member, "name" | "firstName" | "lastName" | "nickname">,
  query: string,
) {
  const words = normalized(query).split(/\s+/).filter(Boolean);
  const names = normalized(
    [member.name, member.firstName, member.lastName, member.nickname].filter(Boolean).join(" "),
  );
  return words.every((word) => names.includes(word));
}
