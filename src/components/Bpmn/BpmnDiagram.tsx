import { cn } from "cn";
import type { SectionId } from "../../constants/sections";

interface BpmnDiagramProps {
  onTaskClick: (sectionId: SectionId) => void;
}

function BpmnDefs() {
  return (
    <defs>
      {/* Arrow markers (Black) */}
      <marker
        id="bpmn-arrow"
        viewBox="0 0 10 10"
        refX="7"
        refY="5"
        markerWidth="9"
        markerHeight="9"
        orient="auto-start-reverse"
      >
        <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#000000" />
      </marker>
      {/* User Task Icon */}
      <g id="user-task-icon" transform="translate(-5,-5.55)">
        <path
          d="M14.28 14.77c0 .53-.15.98-.45 1.36-.3.37-.66.56-1.08.56H6.55c-.42 0-.78-.19-1.1-.56-.3-.38-.45-.83-.45-1.36 0-.48.04-.96.11-1.44.06-.49.18-.93.36-1.33.18-.4.42-.72.73-.97.3-.25.7-.37 1.18-.37.29.28.63.5 1.01.67.39.17.8.25 1.25.25s.87-.08 1.25-.25c.39-.17.73-.39 1.03-.67.47 0 .86.12 1.17.37.3.25.54.57.72.97.18.4.3.84.36 1.33.07.48.11.96.11 1.44zm-1.86-6.44c0 .39-.07.75-.2 1.08-.15.34-.35.64-.61.9-.25.25-.55.45-.89.58-.33.15-.69.22-1.08.22s-.74-.07-1.08-.22c-.34-.13-.64-.33-.89-.58-.25-.26-.45-.56-.59-.9-.15-.33-.22-.69-.22-1.08s.07-.75.22-1.09c.14-.33.34-.63.59-.88.25-.25.55-.44.89-.59.34-.15.7-.22 1.08-.22s.75.07 1.08.22c.34.15.64.34.89.59.26.25.46.55.61.88.13.34.2.7.2 1.09z"
          fill="#0A0E1A"
          fillRule="nonzero"
        />
      </g>
    </defs>
  );
}

function BpmnPoolFrame() {
  return (
    <>
      <rect width="1420" height="600" fill="#FFFFFF" rx="8" />
      <rect
        x="30"
        y="20"
        width="1360"
        height="560"
        rx="6"
        stroke="#000000"
        strokeWidth="1.5"
        strokeOpacity="1"
        fill="#FFFFFF"
        fillOpacity="1"
      />
      <line
        x1="65"
        y1="20"
        x2="65"
        y2="580"
        stroke="#000000"
        strokeWidth="1.5"
        strokeOpacity="1"
      />
      <text
        x="47.5"
        y="300"
        fill="#000000"
        fillOpacity="1"
        fontSize="15"
        fontWeight="bold"
        transform="rotate(-90,47.5,300)"
        textAnchor="middle"
        dominantBaseline="middle"
        className="font-body"
      >
        Portfolio
      </text>
    </>
  );
}

interface BpmnTaskNodeProps {
  x: number;
  y: number;
  iconX: number;
  iconY: number;
  textX: number;
  textY: number;
  label: string;
  sectionId: SectionId;
  ariaLabel: string;
  onTaskClick: (sectionId: SectionId) => void;
  hoverFillClass?: string;
  hoverStrokeClass?: string;
  rx?: number;
}

function BpmnTaskNode({
  x,
  y,
  iconX,
  iconY,
  textX,
  textY,
  label,
  sectionId,
  ariaLabel,
  onTaskClick,
  hoverFillClass = "group-hover/node:fill-bpmn-hover-fill",
  hoverStrokeClass = "group-hover/node:stroke-bpmn-hover-stroke",
  rx = 6,
}: Readonly<BpmnTaskNodeProps>) {
  return (
    <g
      role="button"
      className="group/node cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent focus-visible:outline-solid"
      tabIndex={0}
      aria-label={`${label}: ${ariaLabel}`}
      onClick={() => onTaskClick(sectionId)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onTaskClick(sectionId);
        }
      }}
    >
      <rect
        x={x}
        y={y}
        width="151"
        height="76.5"
        rx={rx}
        stroke="#1D70B8"
        strokeWidth="1.2"
        fill="#90D3FF"
        aria-hidden="true"
        className={cn(
          "transition-colors duration-200 ease-out group-focus-visible/node:stroke-black group-focus-visible/node:stroke-2",
          hoverFillClass,
          hoverStrokeClass,
        )}
      />
      <use
        href="#user-task-icon"
        x={iconX}
        y={iconY}
        width="11"
        height="13.2"
        aria-hidden="true"
        className="pointer-events-none"
      />
      <text
        x={textX}
        y={textY}
        textAnchor="middle"
        dominantBaseline="central"
        fill="#0A0E1A"
        fontSize="14"
        aria-hidden="true"
        className="pointer-events-none font-body"
      >
        {label}
      </text>
    </g>
  );
}

function BpmnDiagram({ onTaskClick }: Readonly<BpmnDiagramProps>) {
  return (
    <svg
      viewBox="0 0 1420 600"
      className="notranslate h-auto w-full min-w-bpmn-canvas text-accent"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="BPMN 2.0 Interactive Portfolio Navigation Diagram"
    >
      <BpmnDefs />
      <BpmnPoolFrame />

      {/* Start Event */}
      <circle
        cx="110"
        cy="300"
        r="27"
        stroke="#000000"
        strokeWidth="1.5"
        fill="#FDD061"
      />
      <text
        x="110"
        y="345"
        textAnchor="middle"
        fill="#000000"
        fillOpacity="1"
        fontSize="14"
        className="font-body"
      >
        <tspan x="110" dy="0">
          Visit
        </tspan>
        <tspan x="110" dy="16">
          started
        </tspan>
      </text>

      {/* Flow: Start -> Hero */}
      <path
        d="M 137,300 L 164.5,300"
        stroke="#000000"
        strokeWidth="1.2"
        markerEnd="url(#bpmn-arrow)"
      />

      <BpmnTaskNode
        x={164.5}
        y={261.75}
        iconX={168.5}
        iconY={267.75}
        textX={240}
        textY={300}
        label="Read Intro"
        sectionId="home"
        ariaLabel="Navigate to Home section"
        onTaskClick={onTaskClick}
      />

      {/* Flow: Hero -> Gateway */}
      <path
        d="M 315.5,300 L 358,300"
        stroke="#000000"
        strokeWidth="1.2"
        markerEnd="url(#bpmn-arrow)"
      />

      {/* Split Parallel Gateway */}
      <path
        d="M 385,273 L 412,300 L 385,327 L 358,300 Z"
        stroke="#000000"
        strokeWidth="1.5"
        fill="#FDD061"
      />
      <path
        d="M 385,285 L 385,315 M 370,300 L 400,300"
        stroke="#000000"
        strokeWidth="5"
      />

      {/* Parallel Gateway branches */}
      <path
        d="M 412,300 L 457,300 L 457,80 L 502,80"
        stroke="#000000"
        strokeWidth="1.2"
        markerEnd="url(#bpmn-arrow)"
      />
      <path
        d="M 412,300 L 457,300 L 457,190 L 502,190"
        stroke="#000000"
        strokeWidth="1.2"
        markerEnd="url(#bpmn-arrow)"
      />
      <path
        d="M 412,300 L 502,300"
        stroke="#000000"
        strokeWidth="1.2"
        markerEnd="url(#bpmn-arrow)"
      />
      <path
        d="M 412,300 L 457,300 L 457,410 L 502,410"
        stroke="#000000"
        strokeWidth="1.2"
        markerEnd="url(#bpmn-arrow)"
      />
      <path
        d="M 412,300 L 457,300 L 457,520 L 502,520"
        stroke="#000000"
        strokeWidth="1.2"
        markerEnd="url(#bpmn-arrow)"
      />

      <BpmnTaskNode
        x={502}
        y={41.75}
        iconX={506}
        iconY={47.75}
        textX={577.5}
        textY={80}
        label="Browse Case Studies"
        sectionId="work"
        ariaLabel="Navigate to Case Studies section"
        onTaskClick={onTaskClick}
        rx={5}
      />

      <BpmnTaskNode
        x={502}
        y={151.75}
        iconX={506}
        iconY={157.75}
        textX={577.5}
        textY={190}
        label="Review Skills"
        sectionId="skills"
        ariaLabel="Navigate to Skills section"
        onTaskClick={onTaskClick}
        rx={5}
      />

      <BpmnTaskNode
        x={502}
        y={261.75}
        iconX={506}
        iconY={267.75}
        textX={577.5}
        textY={300}
        label="View Process Models"
        sectionId="processes"
        ariaLabel="Navigate to Process Models section"
        onTaskClick={onTaskClick}
        rx={5}
      />

      <BpmnTaskNode
        x={502}
        y={371.75}
        iconX={506}
        iconY={377.75}
        textX={577.5}
        textY={410}
        label="Read Journal"
        sectionId="journal"
        ariaLabel="Navigate to Journal section"
        onTaskClick={onTaskClick}
        rx={5}
      />

      <BpmnTaskNode
        x={502}
        y={481.75}
        iconX={506}
        iconY={487.75}
        textX={577.5}
        textY={520}
        label="Read FAQ"
        sectionId="faq"
        ariaLabel="Navigate to FAQ section"
        onTaskClick={onTaskClick}
        rx={5}
      />

      {/* Branch merges to Join Parallel Gateway */}
      <path
        d="M 653,80 L 698,80 L 698,300 L 743,300"
        stroke="#000000"
        strokeWidth="1.2"
        markerEnd="url(#bpmn-arrow)"
      />
      <path
        d="M 653,190 L 698,190 L 698,300 L 743,300"
        stroke="#000000"
        strokeWidth="1.2"
      />
      <path d="M 653,300 L 743,300" stroke="#000000" strokeWidth="1.2" />
      <path
        d="M 653,410 L 698,410 L 698,300 L 743,300"
        stroke="#000000"
        strokeWidth="1.2"
      />
      <path
        d="M 653,520 L 698,520 L 698,300 L 743,300"
        stroke="#000000"
        strokeWidth="1.2"
      />

      {/* Join Parallel Gateway */}
      <path
        d="M 770,273 L 797,300 L 770,327 L 743,300 Z"
        stroke="#000000"
        strokeWidth="1.5"
        fill="#FDD061"
      />
      <path
        d="M 770,285 L 770,315 M 755,300 L 785,300"
        stroke="#000000"
        strokeWidth="5"
      />

      <path
        d="M 797,300 L 852,300"
        stroke="#000000"
        strokeWidth="1.2"
        markerEnd="url(#bpmn-arrow)"
      />

      {/* Exclusive Gateway: Contact wanted? */}
      <path
        d="M 879,273 L 906,300 L 879,327 L 852,300 Z"
        stroke="#000000"
        strokeWidth="1.5"
        fill="#FDD061"
      />
      <text
        x="879"
        y="345"
        textAnchor="middle"
        fill="#000000"
        fillOpacity="1"
        fontSize="14"
        className="font-body"
      >
        <tspan x="879" dy="0">
          Reach
        </tspan>
        <tspan x="879" dy="16">
          out?
        </tspan>
      </text>

      {/* Flow Yes -> Contact Task */}
      <path
        d="M 906,300 L 1026,300"
        stroke="#000000"
        strokeWidth="1.2"
        markerEnd="url(#bpmn-arrow)"
      />
      <text
        x="996"
        y="322"
        textAnchor="middle"
        fill="#000000"
        fillOpacity="1"
        fontSize="14"
        className="font-body"
      >
        Yes
      </text>

      <BpmnTaskNode
        x={1026}
        y={261.75}
        iconX={1030}
        iconY={267.75}
        textX={1101.5}
        textY={300}
        label="Get in Touch"
        sectionId="contact"
        ariaLabel="Navigate to Contact section"
        onTaskClick={onTaskClick}
      />

      {/* Flow No -> End Event */}
      <path
        d="M 906,300 L 966,300 L 966,390 L 1237,390 L 1237,300 L 1297,300"
        stroke="#000000"
        strokeWidth="1.2"
        markerEnd="url(#bpmn-arrow)"
      />
      <text
        x="1101.5"
        y="412"
        textAnchor="middle"
        fill="#000000"
        fillOpacity="1"
        fontSize="14"
        className="font-body"
      >
        No
      </text>

      {/* Merge Contact flow to End */}
      <path
        d="M 1177,300 L 1297,300"
        stroke="#000000"
        strokeWidth="1.2"
        markerEnd="url(#bpmn-arrow)"
      />

      {/* End Event */}
      <circle
        cx="1324"
        cy="300"
        r="27"
        stroke="#000000"
        strokeWidth="3"
        fill="#FDD061"
      />
      <text
        x="1324"
        y="345"
        textAnchor="middle"
        fill="#000000"
        fillOpacity="1"
        fontSize="14"
        className="font-body"
      >
        <tspan x="1324" dy="0">
          Visit
        </tspan>
        <tspan x="1324" dy="16">
          ended
        </tspan>
      </text>
    </svg>
  );
}

export default BpmnDiagram;
