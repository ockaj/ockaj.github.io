import type { ComponentType } from "react";
import { m } from "motion/react";
import {
  BoxIcon,
  Zap,
  Database,
  Briefcase,
  Palette,
  FileText,
  Languages,
} from "./Icons";
import { StaticGlass } from "./LiquidGlass/StaticGlass";
import { usePrefersReducedMotion } from "../hooks/useMediaQuery";
import { cn } from "cn";
import {
  cardStaggerVariants,
  containerStaggerVariants,
  getSectionRevealProps,
} from "../utils/motionVariants";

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
    gridSpan: "lg:col-span-2",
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
    gridSpan: "lg:col-span-1",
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
    gridSpan: "lg:col-span-1",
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
    gridSpan: "lg:col-span-2",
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
    gridSpan: "lg:col-span-2",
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
    gridSpan: "lg:col-span-1",
    isWide: false,
  },
];

const LANGUAGES = [
  { language: "Slovak", level: "Native" },
  { language: "English", level: "B2" },
  { language: "Russian", level: "B1" },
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
        className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
        variants={containerVariants}
        {...getSectionRevealProps()}
      >
        {SKILL_CATEGORIES.map((category) => (
          <m.div
            key={category.title}
            variants={cardVariants}
            custom={prefersReducedMotion}
            className={cn(category.gridSpan, "h-full min-w-0")}
          >
            {category.isWide ? (
              <WideSkillCard category={category} />
            ) : (
              <CompactSkillCard category={category} />
            )}
          </m.div>
        ))}

        {/* Languages closing bento strip */}
        <m.div
          variants={cardVariants}
          custom={prefersReducedMotion}
          className="min-w-0 sm:col-span-2 lg:col-span-3"
        >
          <StaticGlass
            as="div"
            roundedClass="rounded-2xl"
            className="@container w-full px-6 py-5 text-left lg:px-8 lg:py-6"
          >
            <div
              data-no-skeleton=""
              className="flex min-w-0 flex-col gap-5 @xl:grid @xl:grid-cols-12 @xl:items-stretch @xl:gap-8"
            >
              <div className="flex min-w-0 items-center gap-3 @xl:col-span-4 @xl:border-r @xl:border-white/8 @xl:pr-6">
                <Languages
                  size={20}
                  className="shrink-0 text-muted transition-colors duration-300 group-hover:text-accent"
                />
                <h3 className="text-lg font-semibold text-balance text-text-primary lg:text-xl">
                  Languages
                </h3>
              </div>

              <ul className="grid min-w-0 list-none grid-cols-1 divide-y divide-white/8 @xl:col-span-8 @xl:grid-cols-3 @xl:divide-x @xl:divide-y-0">
                {LANGUAGES.map((lang) => (
                  <li
                    key={lang.language}
                    className="flex items-baseline justify-between gap-2 py-2.5 first:pt-0 last:pb-0 @xl:flex-col @xl:justify-center @xl:gap-0.5 @xl:px-6 @xl:py-0 @xl:first:pl-0 @xl:last:pr-0"
                  >
                    <span className="text-sm font-semibold text-text-primary">
                      {lang.language}
                    </span>
                    <span className="text-sm text-muted/85 tabular-nums">
                      {lang.level}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </StaticGlass>
        </m.div>
      </m.div>
    </div>
  );
}

interface Category {
  title: string;
  summary: string;
  icon: ComponentType<{ size?: number; className?: string }>;
  skills: string[];
  gridSpan: string;
  isWide: boolean;
}

function SkillItem({
  skill,
  className,
}: Readonly<{ skill: string; className?: string }>) {
  return (
    <li
      className={cn(
        "skill-item-hover min-w-0 cursor-default text-sm leading-relaxed text-pretty text-muted/85",
        className,
      )}
    >
      {skill}
    </li>
  );
}

interface SkillCardVariantProps {
  category: Category;
}

function WideSkillCard({ category }: Readonly<SkillCardVariantProps>) {
  const Icon = category.icon;
  const lastRowStart =
    category.skills.length - (category.skills.length % 2 === 0 ? 2 : 1);

  return (
    <StaticGlass
      as="div"
      roundedClass="rounded-2xl"
      className="@container size-full flex-col items-stretch justify-start p-6 text-left lg:p-8"
    >
      <div
        data-no-skeleton=""
        className="flex size-full min-w-0 flex-col justify-between gap-5 @lg:grid @lg:grid-cols-12 @lg:items-stretch @lg:gap-8"
      >
        <div className="flex min-w-0 flex-col justify-between gap-4 @lg:col-span-5 @lg:border-r @lg:border-white/8 @lg:pr-6">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <Icon
                size={20}
                className="shrink-0 text-muted transition-colors duration-300 group-hover:text-accent"
              />
              <h3 className="text-lg font-semibold text-balance text-text-primary lg:text-xl">
                {category.title}
              </h3>
            </div>
            <p className="text-sm leading-relaxed text-pretty text-muted/75">
              {category.summary}
            </p>
          </div>
        </div>

        <ul className="min-w-0 list-none divide-y divide-white/8 @lg:col-span-7 @lg:grid @lg:grid-cols-2 @lg:content-center @lg:gap-x-6 @lg:divide-y-0">
          {category.skills.map((skill, idx) => (
            <SkillItem
              key={skill}
              skill={skill}
              className={cn(
                "py-1.5 first:pt-0 last:pb-0 @lg:flex @lg:items-center @lg:py-2 @lg:first:pt-2 @lg:last:pb-2",
                idx < lastRowStart && "@lg:border-b @lg:border-white/8",
              )}
            />
          ))}
        </ul>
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
      className="size-full flex-col items-stretch justify-start p-6 text-left lg:p-8"
    >
      <div
        data-no-skeleton=""
        className="flex size-full min-w-0 flex-col justify-between gap-5"
      >
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <Icon
              size={20}
              className="shrink-0 text-muted transition-colors duration-300 group-hover:text-accent"
            />
            <h3 className="text-lg font-semibold text-balance text-text-primary lg:text-xl">
              {category.title}
            </h3>
          </div>
          <p className="text-sm leading-relaxed text-pretty text-muted/75">
            {category.summary}
          </p>
        </div>

        <ul className="min-w-0 list-none divide-y divide-white/8">
          {category.skills.map((skill) => (
            <SkillItem
              key={skill}
              skill={skill}
              className="py-1.5 first:pt-0 last:pb-0"
            />
          ))}
        </ul>
      </div>
    </StaticGlass>
  );
}

export default Skills;
