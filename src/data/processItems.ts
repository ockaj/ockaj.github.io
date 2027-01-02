const THUMBNAIL_WIDTHS = [512, 768, 1024] as const;
type ThumbnailWidth = (typeof THUMBNAIL_WIDTHS)[number];

export const PROCESS_CARD_IMAGE_SIZES =
  "(min-width: 1280px) 491px, (min-width: 1024px) 383px, (min-width: 768px) 72vw, 65vw";

function buildThumbnailStem(svgPath: string): string {
  return svgPath.replace(/\.svg$/i, "");
}

function createVariantAsset(
  svgPath: string,
  width: number,
  height: number,
): Pick<
  ProcessModelVariant,
  "image" | "thumbnail" | "thumbnailSrcSet" | "width" | "height"
> {
  const stem = buildThumbnailStem(svgPath);
  return {
    image: svgPath,
    thumbnail: `${stem}_768w.webp`,
    thumbnailSrcSet: THUMBNAIL_WIDTHS.map(
      (w) => `${stem}_${w}w.webp ${w}w`,
    ).join(", "),
    width,
    height,
  };
}

export function getPreferredThumbnailUrl(
  svgPath: string,
  viewportWidth: number,
  dpr = 1,
): string {
  let cssWidth: number;
  if (viewportWidth >= 1280) {
    cssWidth = 491;
  } else if (viewportWidth >= 1024) {
    cssWidth = 383;
  } else if (viewportWidth >= 768) {
    cssWidth = viewportWidth * 0.72;
  } else {
    cssWidth = viewportWidth * 0.65;
  }

  const physicalTarget = cssWidth * Math.max(1, dpr);
  let chosen: ThumbnailWidth = 1024;
  if (physicalTarget <= 512) {
    chosen = 512;
  } else if (physicalTarget <= 768) {
    chosen = 768;
  }

  return `${buildThumbnailStem(svgPath)}_${chosen}w.webp`;
}

interface ProcessModelVariant {
  description: string;
  image: string;
  thumbnail: string;
  thumbnailSrcSet: string;
  width: number;
  height: number;
  specTags?: string[];
}

export interface ProcessTopic {
  id: number;
  title: string;
  category: string;
  metrics?: string;
  source: ProcessModelVariant;
  optimized: ProcessModelVariant;
}

export const PROCESS_VIEW_MODES = [
  { value: "source", label: "Source" },
  { value: "optimized", label: "Optimized" },
] as const;

export type ProcessViewMode = (typeof PROCESS_VIEW_MODES)[number]["value"];

export const PROCESS_TOPICS: ProcessTopic[] = [
  {
    id: 1,
    title: "Conflict Resolution",
    category: "BPMN 2.0 Process Model",
    metrics: "Cycle Time · Escalation Rate",
    source: {
      description:
        "Original process captured directly from legacy staff notes, showing missing decision gateways and unhandled escalation loops.",
      ...createVariantAsset(
        "/BPMN_models/riesenie_situacii/situacie_v1.svg",
        1024,
        422,
      ),
      specTags: [
        "Raw Legacy Blueprint",
        "Unoptimized Gateways",
        "Implicit Deadlocks",
      ],
    },
    optimized: {
      description:
        "Refactored process flow with explicit XOR decision gateways, defined SLA escalation limits, and clear role swimlanes.",
      ...createVariantAsset(
        "/BPMN_models/riesenie_situacii/situacie_v2.svg",
        1024,
        422,
      ),
      specTags: [
        "Syntax Validation",
        "Gateway Logic Corrected",
        "Swimlane Alignment",
      ],
    },
  },
  {
    id: 2,
    title: "Project Coordination",
    category: "BPMN 2.0 Process Model",
    metrics: "Lead Time · Handoff Efficiency",
    source: {
      description:
        "Legacy coordination flow with redundant handoffs between managers, untracked review delays, and missing error boundary events.",
      ...createVariantAsset(
        "/BPMN_models/koordinacia_projektu/projekt_v1.svg",
        1024,
        333,
      ),
      specTags: ["Unbounded Loops", "Redundant Handoffs", "Legacy Sequence"],
    },
    optimized: {
      description:
        "Streamlined workflow using parallel gateways (AND) for concurrent reviews and intermediate timer events to prevent project stalls.",
      ...createVariantAsset(
        "/BPMN_models/koordinacia_projektu/projekt_v2.svg",
        1024,
        303,
      ),
      specTags: ["Handoff Streamlining", "Parallel Gateways", "Error Boundary"],
    },
  },
  {
    id: 3,
    title: "Class Timetable Creation",
    category: "BPMN 2.0 Process Model",
    metrics: "Scheduling Time · Constraints",
    source: {
      description:
        "Initial scheduling procedure based on unstructured spreadsheets, causing room allocation conflicts and unverified contract workloads.",
      ...createVariantAsset("/BPMN_models/rozvrh/rozvrh_v1.svg", 1024, 503),
      specTags: [
        "Manual Scheduling Overlaps",
        "Implicit Constraints",
        "Legacy Draft",
      ],
    },
    optimized: {
      description:
        "Validated timetable pipeline in ADONIS with automated generation constraints, dual review lanes, and contractor workload checks.",
      ...createVariantAsset("/BPMN_models/rozvrh/rozvrh_v2.svg", 1024, 375),
      specTags: [
        "Resource Allocation",
        "Validation Loop",
        "Swimlane Realignment",
      ],
    },
  },
];

const SOURCE_MODE: ProcessViewMode = "source";
const OPTIMIZED_MODE: ProcessViewMode = "optimized";

export const PROCESS_ITEMS = PROCESS_TOPICS.flatMap((t) => [
  {
    id: t.id * 2 - 1,
    topicId: t.id,
    mode: SOURCE_MODE,
    title: t.title,
    description: t.source.description,
    image: t.source.image,
    specTags: t.source.specTags,
  },
  {
    id: t.id * 2,
    topicId: t.id,
    mode: OPTIMIZED_MODE,
    title: t.title,
    description: t.optimized.description,
    image: t.optimized.image,
    specTags: t.optimized.specTags,
  },
]);

export type ProcessItem = (typeof PROCESS_ITEMS)[number];

export const PROCESS_ITEMS_BY_ID = new Map<number, ProcessItem>(
  PROCESS_ITEMS.map((item) => [item.id, item]),
);

const PROCESS_ITEMS_BY_TOPIC_MODE = new Map<string, ProcessItem>(
  PROCESS_ITEMS.map((item) => [`${item.topicId}:${item.mode}`, item]),
);

export function getProcessItem(
  topicId: number,
  mode: ProcessViewMode,
): ProcessItem | undefined {
  return PROCESS_ITEMS_BY_TOPIC_MODE.get(`${topicId}:${mode}`);
}

export function resolveProcessModalTarget(
  modal: string | null | undefined,
): ProcessItem | null {
  if (!modal?.startsWith("lightbox-")) return null;
  const itemId = Number(modal.slice("lightbox-".length));
  if (Number.isNaN(itemId)) return null;
  return PROCESS_ITEMS_BY_ID.get(itemId) ?? null;
}
