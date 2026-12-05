import { m } from "motion/react";
import { BoxIcon, Zap, Database, Briefcase, Palette, FileText } from "./Icons";
import { StaticGlass } from "./LiquidGlass/StaticGlass";
import BpmnNodeBadge from "./Bpmn/BpmnNodeBadge";
import { usePrefersReducedMotion } from "../hooks/useMediaQuery";
import { isBoneyardBuild } from "../utils/boneyard";
import { cn } from "cn";
import { SPRING } from "../utils/springConfig";
import {
  cardStaggerVariants,
  containerStaggerVariants,
  SECTION_ANIMATE,
  SECTION_VIEWPORT,
} from "../utils/motionVariants";

const isBuildMode = isBoneyardBuild();

const SKILL_CATEGORIES = [
  {
    title: "Process Analysis",
    summary:
      "Mapping workflows, spotting bottlenecks, and designing target states.",
    icon: BoxIcon,
    skills: [
      "BPMN Modeling",
      "AS-IS/TO-BE Analysis",
      "Process Mapping",
      "Problem Identification",
      "Solution Design",
    ],
    gridSpan: "md:col-span-2",
    isWide: true,
  },
  {
    title: "Modeling Tools",
    summary: "Certified formal notation and enterprise modeling suites.",
    icon: Zap,
    skills: [
      "ADONIS (Certified)",
      "Camunda Modeler",
      "Enterprise Architect",
      "UML Fundamentals",
    ],
    gridSpan: "md:col-span-1",
    isWide: false,
  },
  {
    title: "Enterprise Systems",
    summary:
      "Operational architecture across logistics, manufacturing, and HR.",
    icon: Database,
    skills: [
      "ERP Concepts",
      "CRM Architecture",
      "WMS Knowledge",
      "TMS Understanding",
      "HRIS Design",
    ],
    gridSpan: "md:col-span-1",
    isWide: false,
  },
  {
    title: "Business Strategy",
    summary: "Aligning stakeholders, scope, ownership, and delivery schedules.",
    icon: Briefcase,
    skills: [
      "Requirements Specification",
      "RACI Matrix",
      "Gantt Diagram Planning",
      "Change Management",
      "Stakeholder Communication",
    ],
    gridSpan: "md:col-span-2",
    isWide: true,
  },
  {
    title: "Design & Visualization",
    summary: "Turning complex diagrams and data into clear visual systems.",
    icon: Palette,
    skills: [
      "Adobe Photoshop",
      "Adobe Illustrator",
      "Affinity Design",
      "3ds Max",
      "Visual Interface Design",
    ],
    gridSpan: "md:col-span-2",
    isWide: true,
  },
  {
    title: "Office & Analytics",
    summary: "Structured reporting, data modeling, and documentation.",
    icon: FileText,
    skills: [
      "SQL (Basic)",
      "Excel Advanced",
      "PowerPoint",
      "Word",
      "Confluence",
      "Data Analysis & Reporting",
    ],
    gridSpan: "md:col-span-1",
    isWide: false,
  },
];

const LANGUAGES = [
  { language: "Slovak", level: "Native" },
  { language: "English", level: "Fluent (B2)" },
  { language: "Russian", level: "Intermediate (B1)" },
];

const containerVariants = containerStaggerVariants();

const cardVariants = cardStaggerVariants;

function Skills() {
  const prefersReducedMotion = usePrefersReducedMotion();

  return (
    <div className="px-6 md:px-10 lg:px-16">
      {/* Skills Bento Grid */}
      <m.div
        custom={prefersReducedMotion}
        className="grid grid-cols-1 gap-5 md:grid-cols-3"
        variants={containerVariants}
        initial={isBuildMode ? "visible" : "hidden"}
        whileInView={isBuildMode ? undefined : "visible"}
        viewport={isBuildMode ? undefined : SECTION_VIEWPORT}
      >
        {SKILL_CATEGORIES.map((category) => (
          <m.div
            key={category.title}
            variants={cardVariants}
            custom={prefersReducedMotion}
            className={cn(category.gridSpan, "h-full")}
          >
            {category.isWide ? (
              <WideSkillCard category={category} />
            ) : (
              <CompactSkillCard category={category} />
            )}
          </m.div>
        ))}
      </m.div>

      {/* Languages (inline tags) */}
      <m.div
        initial={
          isBuildMode
            ? SECTION_ANIMATE
            : { opacity: 0, y: prefersReducedMotion ? 0 : 30 }
        }
        whileInView={isBuildMode ? undefined : SECTION_ANIMATE}
        transition={prefersReducedMotion ? { duration: 0.15 } : SPRING.hero}
        viewport={isBuildMode ? undefined : SECTION_VIEWPORT}
        className="relative z-30 pt-10 md:pt-14"
      >
        <div className="mb-6 flex items-center gap-3">
          <BpmnNodeBadge type="gateway-parallel" className="translate-y-px" />
          <h3 className="text-lg font-semibold text-text-primary">Languages</h3>
        </div>
        <div className="flex flex-wrap gap-4">
          {LANGUAGES.map((lang) => (
            <StaticGlass
              key={lang.language}
              as="div"
              className="px-4 py-2"
              innerClassName="flex items-center gap-3"
            >
              <span className="text-sm font-semibold text-text-primary">
                {lang.language}
              </span>
              <span className="text-sm text-muted tabular-nums">
                {lang.level}
              </span>
            </StaticGlass>
          ))}
        </div>
      </m.div>
    </div>
  );
}

interface Category {
  title: string;
  summary: string;
  icon: React.ElementType;
  skills: string[];
  gridSpan: string;
  isWide: boolean;
}

function SkillItem({
  skill,
  className,
}: Readonly<{ skill: string; className?: string }>) {
  return (
    <p
      className={cn(
        "skill-item-hover cursor-default text-sm leading-relaxed text-pretty text-muted/85",
        className,
      )}
    >
      {skill}
    </p>
  );
}

interface SkillCardVariantProps {
  category: Category;
}

function WideSkillCard({ category }: Readonly<SkillCardVariantProps>) {
  const Icon = category.icon;

  return (
    <StaticGlass
      as="div"
      roundedClass="rounded-2xl"
      className="size-full flex-col items-stretch justify-start p-6 text-left md:p-8"
    >
      <div className="flex size-full flex-col gap-5 md:grid md:grid-cols-12 md:items-stretch md:gap-8">
        <div className="flex flex-col justify-between gap-4 md:col-span-5 md:border-r md:border-white/8 md:pr-6">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <Icon
                size={20}
                className="shrink-0 text-muted transition-colors duration-300 group-hover:text-accent"
              />
              <h3 className="text-lg font-semibold text-balance text-text-primary md:text-xl">
                {category.title}
              </h3>
            </div>
            <p className="text-sm leading-relaxed text-pretty text-muted/75">
              {category.summary}
            </p>
          </div>
          <span className="text-xs text-muted/55 tabular-nums">
            {category.skills.length} competencies
          </span>
        </div>

        <div className="divide-y divide-white/8 md:col-span-7 md:grid md:grid-cols-2 md:content-center md:gap-x-6 md:divide-y-0">
          {category.skills.map((skill, idx) => (
            <SkillItem
              key={skill}
              skill={skill}
              className={cn(
                "py-2 first:pt-0 last:pb-0 md:flex md:items-end md:py-2 md:first:pt-2 md:last:pb-2",
                idx < category.skills.length - 2 &&
                  "md:border-b md:border-white/8",
              )}
            />
          ))}
        </div>
      </div>
    </StaticGlass>
  );
}

function CompactSkillCard({ category }: Readonly<SkillCardVariantProps>) {
  const Icon = category.icon;

  return (
    <StaticGlass
      as="div"
      roundedClass="rounded-2xl"
      className="size-full flex-col items-stretch justify-start p-6 text-left md:p-8"
    >
      <div className="flex size-full flex-col justify-between gap-5">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <Icon
              size={20}
              className="shrink-0 text-muted transition-colors duration-300 group-hover:text-accent"
            />
            <h3 className="text-lg font-semibold text-balance text-text-primary md:text-xl">
              {category.title}
            </h3>
          </div>
          <p className="text-sm leading-relaxed text-pretty text-muted/75">
            {category.summary}
          </p>
        </div>

        <div className="space-y-4">
          <div className="divide-y divide-white/8">
            {category.skills.map((skill) => (
              <SkillItem
                key={skill}
                skill={skill}
                className="py-1.5 first:pt-0 last:pb-0"
              />
            ))}
          </div>
          <span className="block text-xs text-muted/55 tabular-nums">
            {category.skills.length} competencies
          </span>
        </div>
      </div>
    </StaticGlass>
  );
}

export default Skills;
