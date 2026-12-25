import { ChevronRight } from "../Icons";
import type { CaseStudyDetail } from "../../data/caseStudies";
import { InteractiveGlass } from "../LiquidGlass/Glass";
import MetricCountUp from "./MetricCountUp";

interface CardProps {
  study: CaseStudyDetail;
  onOpen: (study: CaseStudyDetail) => void;
}

function CaseStudyCard({ study, onOpen }: Readonly<CardProps>) {
  return (
    <InteractiveGlass
      as="article"
      roundedClass="rounded-2xl"
      className="w-full cursor-pointer items-stretch justify-start text-left"
      onClick={() => onOpen(study)}
    >
      {/* Content grid */}
      <div
        data-no-skeleton=""
        className="relative z-10 grid size-full grid-cols-1 gap-6 p-6 md:grid-cols-12 md:gap-8 md:p-8"
      >
        {/* Left column: Title, subtitle, solution narrative, tools */}
        <div className="flex flex-col justify-between gap-4 md:col-span-7 md:gap-6">
          <div className="space-y-4">
            {/* Category + Title */}
            <div>
              <p className="mb-1.5 font-display text-lg leading-snug tracking-tight text-accent/90 italic md:text-xl">
                {study.category}
              </p>

              <h3 className="mb-1 line-clamp-2 font-display text-xl text-balance wrap-break-word text-text-primary md:text-2xl">
                {study.title}
              </h3>

              <p className="text-base leading-relaxed text-pretty text-muted">
                {study.subtitle}
              </p>
            </div>

            {/* Solution overview narrative */}
            <p className="line-clamp-2 hidden text-base leading-relaxed text-pretty text-text-primary/80 md:block">
              {study.solution}
            </p>
          </div>

          {/* Tools */}
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-1 text-sm text-muted/85 md:pt-2">
            {study.tools.map((tool, index) => (
              <span key={tool} className="inline-flex items-center gap-2">
                {index > 0 ? (
                  <span
                    aria-hidden="true"
                    className="text-white/25 select-none"
                  >
                    /
                  </span>
                ) : null}
                <span>{tool}</span>
              </span>
            ))}
          </p>
        </div>

        {/* Right column: Results, timeline, CTA */}
        <div className="flex flex-col justify-between gap-4 border-t border-white/8 pt-5 md:col-span-5 md:gap-6 md:border-t-0 md:border-l md:pt-0 md:pl-8">
          <div>
            <p className="mb-3 text-sm font-medium text-muted/80">
              Key results
            </p>
            <div className="space-y-3">
              {study.results.map((result) => (
                <div
                  key={`${result.metric}::${result.description}`}
                  className="case-study-metric-hover flex items-baseline gap-3"
                >
                  <span className="case-study-metric-hover-val font-display text-xl tracking-tight text-accent tabular-nums md:text-3xl">
                    <MetricCountUp value={result.metric} />
                  </span>
                  <span className="case-study-metric-hover-desc text-sm leading-relaxed text-pretty text-muted md:text-base">
                    {result.description}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-sm font-medium text-muted/80">Timeline</p>
            <p className="text-base leading-relaxed text-pretty text-text-primary/85 tabular-nums">
              {study.timeline}
            </p>
          </div>

          {/* CTA */}
          <div className="flex justify-end">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpen(study);
              }}
              aria-label={`View project: ${study.title}`}
              className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-semibold text-accent transition-colors duration-200 group-hover:text-accent/80 focus-visible:rounded-md focus-visible:underline focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none"
            >
              <span>View project</span>
              <ChevronRight
                size={16}
                className="transition-transform duration-300 group-hover:translate-x-0.5"
              />
            </button>
          </div>
        </div>
      </div>
    </InteractiveGlass>
  );
}

export default CaseStudyCard;
