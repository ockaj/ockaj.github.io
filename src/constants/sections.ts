export type SectionId =
  "home" | "work" | "skills" | "processes" | "journal" | "faq" | "contact";

export const SECTION_IDS = [
  "home",
  "work",
  "skills",
  "processes",
  "journal",
  "faq",
  "contact",
] as const satisfies readonly SectionId[];

const SECTION_ID_SET: ReadonlySet<string> = new Set<string>(SECTION_IDS);

export function isSectionId(value: string): value is SectionId {
  return SECTION_ID_SET.has(value);
}

export const SECTION_INDEX_BY_ID: ReadonlyMap<string, number> = new Map(
  SECTION_IDS.map((id, index) => [id, index]),
);

export const PRIMARY_NAV_LINKS = [
  { id: "work", label: "Case Studies" },
  { id: "skills", label: "Skills" },
  { id: "processes", label: "Models" },
  { id: "journal", label: "Articles" },
  { id: "faq", label: "FAQ" },
] as const;
