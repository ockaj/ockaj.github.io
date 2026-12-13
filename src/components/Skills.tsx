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
        className="grid grid-cols-1 gap-5 md:grid-cols-3"
        variants={containerVariants}
        {...getSectionRevealProps()}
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

        {/* Languages closing bento strip */}
        <m.div
          variants={cardVariants}
          custom={prefersReducedMotion}
          className="md:col-span-3"
        >
          <StaticGlass
            as="div"
            roundedClass="rounded-2xl"
            className="w-full px-6 py-5 text-left md:px-8 md:py-6"
          >
            <div
              data-no-skeleton=""
              className="flex flex-col gap-5 md:grid md:grid-cols-12 md:items-stretch md:gap-8"
            >
              <div className="flex items-center gap-3 md:col-span-4 md:border-r md:border-white/8 md:pr-6">
                <Languages
                  size={20}
                  className="shrink-0 text-muted transition-colors duration-300 group-hover:text-accent"
                />
                <h3 className="text-lg font-semibold text-text-primary">
                  Languages
                </h3>
              </div>

              <div className="grid grid-cols-1 divide-y divide-white/8 md:col-span-8 md:grid-cols-3 md:divide-x md:divide-y-0">
                {LANGUAGES.map((lang) => (
                  <div
                    key={lang.language}
                    className="flex items-baseline justify-between gap-2 py-2.5 first:pt-0 last:pb-0 md:flex-col md:justify-center md:gap-0.5 md:px-6 md:py-0 md:first:pl-0 md:last:pr-0"
                  >
                    <span className="text-sm font-semibold text-text-primary">
                      {lang.language}
                    </span>
                    <span className="text-sm text-muted/85 tabular-nums">
                      {lang.level}
                    </span>
                  </div>
                ))}
              </div>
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
      <div
        data-no-skeleton=""
        className="flex size-full flex-col gap-5 lg:grid lg:grid-cols-12 lg:items-stretch lg:gap-8"
      >
        <div className="flex flex-col justify-between gap-4 lg:col-span-5 lg:border-r lg:border-white/8 lg:pr-6">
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
        </div>

        <div className="divide-y divide-white/8 md:grid md:grid-cols-2 md:content-center md:gap-x-6 md:divide-y-0 lg:col-span-7">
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
      <div
        data-no-skeleton=""
        className="flex size-full flex-col justify-between gap-5"
      >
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

        <div className="divide-y divide-white/8">
          {category.skills.map((skill) => (
            <SkillItem
              key={skill}
              skill={skill}
              className="py-1.5 first:pt-0 last:pb-0"
            />
          ))}
        </div>
      </div>
    </StaticGlass>
  );
}

export default Skills;
