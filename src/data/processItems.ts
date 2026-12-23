interface ProcessModelVariant {
  description: string;
  image: string;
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
      image: "/BPMN_models/riesenie_situacii/situacie_v1.svg",
      specTags: [
        "Raw Legacy Blueprint",
        "Unoptimized Gateways",
        "Implicit Deadlocks",
      ],
    },
    optimized: {
      description:
        "Refactored process flow with explicit XOR decision gateways, defined SLA escalation limits, and clear role swimlanes.",
      image: "/BPMN_models/riesenie_situacii/situacie_v2.svg",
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
      image: "/BPMN_models/koordinacia_projektu/projekt_v1.svg",
      specTags: ["Unbounded Loops", "Redundant Handoffs", "Legacy Sequence"],
    },
    optimized: {
      description:
        "Streamlined workflow using parallel gateways (AND) for concurrent reviews and intermediate timer events to prevent project stalls.",
      image: "/BPMN_models/koordinacia_projektu/projekt_v2.svg",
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
      image: "/BPMN_models/rozvrh/rozvrh_v1.svg",
      specTags: [
        "Manual Scheduling Overlaps",
        "Implicit Constraints",
        "Legacy Draft",
      ],
    },
    optimized: {
      description:
        "Validated timetable pipeline in ADONIS with automated generation constraints, dual review lanes, and contractor workload checks.",
      image: "/BPMN_models/rozvrh/rozvrh_v2.svg",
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
