import type { ReactNode } from "react";
import Tooltip from "../Tooltip";
import { cn } from "cn";

type BpmnType =
  | "start-event-none"
  | "end-event-none"
  | "task"
  | "gateway-or"
  | "gateway-parallel"
  | "subprocess-collapsed"
  | "intermediate-event-catch-message"
  | "user-task"
  | "script-task";

const BPMN_LABELS: { readonly [K in BpmnType]: string } = {
  "start-event-none": "BPMN None Start Event",
  "end-event-none": "BPMN None End Event",
  task: "BPMN Task",
  "gateway-or": "BPMN Inclusive (OR) Gateway",
  "gateway-parallel": "BPMN Parallel Gateway",
  "subprocess-collapsed": "BPMN Collapsed Sub-Process",
  "intermediate-event-catch-message": "BPMN Message Intermediate Catch Event",
  "user-task": "BPMN User Task",
  "script-task": "BPMN Script Task",
};

const BPMN_DESCRIPTIONS: { readonly [K in BpmnType]: string } = {
  "start-event-none": "BPMN None Start Event: Shows where the workflow begins.",
  "end-event-none": "BPMN None End Event: Shows where the workflow finishes.",
  task: "BPMN Task: A single action or step that needs to be done.",
  "gateway-or":
    "BPMN Inclusive (OR) Gateway: A step where the path splits into one or more options depending on choices.",
  "gateway-parallel":
    "BPMN Parallel Gateway: A point where multiple actions happen at the same time.",
  "subprocess-collapsed":
    "BPMN Collapsed Sub-Process: A group of nested steps bundled together to keep the main diagram clean.",
  "intermediate-event-catch-message":
    "BPMN Message Intermediate Catch Event: A pause in the flow until a message or notification is received.",
  "user-task": "BPMN User Task: A task that must be done manually by a person.",
  "script-task":
    "BPMN Script Task: A step that runs automatically using computer code.",
};

function renderBpmnGlyph(type: BpmnType): ReactNode {
  switch (type) {
    case "start-event-none":
      return (
        <circle
          cx="10"
          cy="10"
          r="7.5"
          fill="currentColor"
          fillOpacity="0.18"
          stroke="currentColor"
          strokeWidth="1.5"
        />
      );
    case "end-event-none":
      return (
        <circle
          cx="10"
          cy="10"
          r="7"
          fill="currentColor"
          fillOpacity="0.18"
          stroke="currentColor"
          strokeWidth="2.5"
        />
      );
    case "task":
      return (
        <rect
          x="2.25"
          y="4"
          width="15.5"
          height="12"
          rx="2.25"
          fill="currentColor"
          fillOpacity="0.18"
          stroke="currentColor"
          strokeWidth="1.5"
        />
      );
    case "gateway-or":
      return (
        <>
          <path
            d="M9.1 2.65L2.65 9.1A1.25 1.25 0 0 0 2.65 10.9L9.1 17.35A1.25 1.25 0 0 0 10.9 17.35L17.35 10.9A1.25 1.25 0 0 0 17.35 9.1L10.9 2.65A1.25 1.25 0 0 0 9.1 2.65Z"
            fill="currentColor"
            fillOpacity="0.18"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <circle
            cx="10"
            cy="10"
            r="3"
            stroke="currentColor"
            strokeWidth="1.5"
          />
        </>
      );
    case "gateway-parallel":
      return (
        <>
          <path
            d="M9.1 2.65L2.65 9.1A1.25 1.25 0 0 0 2.65 10.9L9.1 17.35A1.25 1.25 0 0 0 10.9 17.35L17.35 10.9A1.25 1.25 0 0 0 17.35 9.1L10.9 2.65A1.25 1.25 0 0 0 9.1 2.65Z"
            fill="currentColor"
            fillOpacity="0.18"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M10 6.75V13.25M6.75 10H13.25"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </>
      );
    case "subprocess-collapsed":
      return (
        <>
          <rect
            x="2.25"
            y="4"
            width="15.5"
            height="12"
            rx="2.25"
            fill="currentColor"
            fillOpacity="0.18"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <rect
            x="6.75"
            y="10.25"
            width="6.5"
            height="5.75"
            rx="0.85"
            stroke="currentColor"
            strokeWidth="1.25"
          />
          <path
            d="M10 11.75V14.5M8.625 13.125H11.375"
            stroke="currentColor"
            strokeWidth="1.15"
            strokeLinecap="round"
          />
        </>
      );
    case "intermediate-event-catch-message":
      return (
        <>
          <circle
            cx="10"
            cy="10"
            r="8.25"
            fill="currentColor"
            fillOpacity="0.18"
            stroke="currentColor"
            strokeWidth="1.25"
          />
          <circle
            cx="10"
            cy="10"
            r="6"
            stroke="currentColor"
            strokeWidth="1.15"
          />
          <rect
            x="6.75"
            y="7.85"
            width="6.5"
            height="4.3"
            rx="0.75"
            stroke="currentColor"
            strokeWidth="1.15"
          />
          <path
            d="M7.15 8.25L10 10.4L12.85 8.25"
            stroke="currentColor"
            strokeWidth="1.15"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      );
    case "user-task":
      return (
        <>
          <rect
            x="2.25"
            y="4"
            width="15.5"
            height="12"
            rx="2.25"
            fill="currentColor"
            fillOpacity="0.18"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <circle
            cx="7.5"
            cy="7.75"
            r="1.4"
            stroke="currentColor"
            strokeWidth="1.25"
          />
          <path
            d="M5 12.25C5 10.95 6.1 10.1 7.5 10.1C8.9 10.1 10 10.95 10 12.25"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeLinecap="round"
          />
        </>
      );
    case "script-task":
      return (
        <>
          <rect
            x="2.25"
            y="4"
            width="15.5"
            height="12"
            rx="2.25"
            fill="currentColor"
            fillOpacity="0.18"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <path
            d="M5.5 7.5H9.5M5.5 10H11M5.5 12.5H8.75"
            stroke="currentColor"
            strokeWidth="1.35"
            strokeLinecap="round"
          />
        </>
      );
  }
}

interface BpmnNodeBadgeProps {
  type: BpmnType;
  size?: "inline" | "heading";
  className?: string;
}

function BpmnNodeBadge({
  type,
  size = "inline",
  className = "",
}: Readonly<BpmnNodeBadgeProps>) {
  return (
    <Tooltip content={BPMN_DESCRIPTIONS[type]} label={BPMN_LABELS[type]}>
      <span
        translate="no"
        className={cn(
          "notranslate inline-flex -translate-y-subpixel items-center justify-center text-accent",
          className,
        )}
        aria-hidden="true"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 20 20"
          fill="none"
          className={cn(
            "shrink-0",
            size === "heading" ? "size-bpmn-heading" : "size-5",
          )}
        >
          {renderBpmnGlyph(type)}
        </svg>
      </span>
    </Tooltip>
  );
}

export default BpmnNodeBadge;
