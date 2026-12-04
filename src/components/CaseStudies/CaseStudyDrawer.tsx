import { m } from "motion/react";
import { Activity, FileText } from "../Icons";
import type { CaseStudyDetail } from "../../data/caseStudies";
import { LiquidGlassButton } from "../LiquidGlass/Button";
import { StaticGlass } from "../LiquidGlass/StaticGlass";
import BaseDrawer from "../BaseDrawer";
import {
  drawerContentVariants,
  drawerItemVariants,
} from "../../utils/motionVariants";
import { CONTACT_EMAIL } from "../../constants/contact";
import { mdxComponents } from "../../utils/mdxComponents";
import MetricCountUp from "./MetricCountUp";
import { usePrefersReducedMotion } from "../../hooks/useMediaQuery";

interface DrawerProps {
  open: boolean;
  study: CaseStudyDetail | null;
  onClose: () => void;
  onExitComplete?: () => void;
}

function CaseStudyDrawer({
  open,
  study,
  onClose,
  onExitComplete,
}: Readonly<DrawerProps>) {
  const prefersReducedMotion = usePrefersReducedMotion();

  if (!study) return null;

  return (
    <BaseDrawer
      open={open}
      title="Process Audit Case File"
      icon={<Activity size={14} className="text-accent" />}
      onClose={onClose}
      maxWidthClass="max-w-4xl"
      hashId={`case-study-${study.id}`}
      onExitComplete={onExitComplete}
    >
      {/* Scrollable Content Container */}
      <m.div
        custom={prefersReducedMotion}
        variants={drawerContentVariants}
        initial="hidden"
        animate="visible"
        className="flex-1 touch-pan-y space-y-8 overflow-y-auto overscroll-contain p-6 pb-safe-6 select-text md:p-8 md:pb-8"
      >
        {/* Header */}
        <m.div variants={drawerItemVariants} custom={prefersReducedMotion}>
          <div className="mb-2 flex items-center gap-2">
            <span className="size-1.5 rounded-full bg-accent" />
            <span className="text-sm font-bold tracking-wider text-accent uppercase">
              {study.category}
            </span>
          </div>
          <h3 className="font-display text-2xl text-balance text-text-primary md:text-3xl">
            {study.title}
          </h3>
          <p className="mt-0.5 text-sm leading-relaxed text-pretty text-muted md:text-base">
            {study.subtitle}
          </p>
        </m.div>

        {/* Core Info */}
        <m.div
          variants={drawerItemVariants}
          custom={prefersReducedMotion}
          className="space-y-4"
        >
          <h3 className="border-b border-white/10 pb-1.5 text-lg font-semibold text-balance text-text-primary/90">
            Client profile
          </h3>
          <p className="text-base leading-relaxed font-normal text-pretty text-text-primary/95">
            {study.client}
          </p>
          <div className="markdown-prose text-base leading-relaxed text-pretty text-text-primary/80">
            <study.Content components={mdxComponents} />
          </div>
        </m.div>

        {/* Results Grid */}
        <m.div
          variants={drawerItemVariants}
          custom={prefersReducedMotion}
          className="space-y-4"
        >
          <h3 className="border-b border-white/10 pb-1.5 text-lg font-semibold text-balance text-text-primary/90">
            Proven operations impact
          </h3>
          {study.results.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
              {study.results.map((res) => (
                <StaticGlass
                  key={`${res.metric}::${res.description}`}
                  roundedClass="rounded-xl"
                  className="w-full p-3 text-center select-text"
                  innerClassName="flex flex-col items-center justify-center"
                >
                  <p className="font-display text-xl tracking-tight text-accent tabular-nums md:text-2xl">
                    <MetricCountUp value={res.metric} />
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-pretty text-muted">
                    {res.description}
                  </p>
                </StaticGlass>
              ))}
            </div>
          ) : (
            <StaticGlass
              roundedClass="rounded-xl"
              className="w-full p-4 text-center text-muted"
            >
              <p className="text-sm">
                Operational impact metrics will be published upon project
                conclusion.
              </p>
            </StaticGlass>
          )}
        </m.div>

        {/* AS-IS vs TO-BE comparison */}
        {study.asIsFlow.length > 0 || study.toBeFlow.length > 0 ? (
          <m.div
            variants={drawerItemVariants}
            custom={prefersReducedMotion}
            className="space-y-4"
          >
            <h3 className="border-b border-white/10 pb-1.5 text-lg font-semibold text-balance text-text-primary/90">
              Process modeling & auditing
            </h3>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {/* AS-IS */}
              {study.asIsFlow.length > 0 ? (
                <StaticGlass
                  roundedClass="rounded-2xl"
                  tint="color-mix(in srgb, var(--color-red-500) 8%, hsl(var(--surface)))"
                  className="w-full p-4 select-text"
                >
                  <div className="mb-3 flex items-center gap-2 text-sm font-bold tracking-wider text-red-400 uppercase">
                    <div className="size-1.5 rounded-full bg-red-400" />
                    <span>Legacy Source Materials</span>
                  </div>
                  <ul className="space-y-3">
                    {study.asIsFlow.map((step) => (
                      <li
                        key={step}
                        className="flex gap-2 text-sm leading-relaxed text-muted"
                      >
                        <span className="shrink-0 text-red-400/80">✕</span>
                        <span className="text-pretty">{step}</span>
                      </li>
                    ))}
                  </ul>
                </StaticGlass>
              ) : null}

              {/* TO-BE */}
              {study.toBeFlow.length > 0 ? (
                <StaticGlass
                  roundedClass="rounded-2xl"
                  tint="color-mix(in srgb, var(--color-emerald-500) 8%, hsl(var(--surface)))"
                  className="w-full p-4 select-text"
                >
                  <div className="mb-3 flex items-center gap-2 text-sm font-bold tracking-wider text-emerald-400 uppercase">
                    <div className="size-1.5 rounded-full bg-emerald-400" />
                    <span>BPMN Process Modeling</span>
                  </div>
                  <ul className="space-y-3">
                    {study.toBeFlow.map((step) => (
                      <li
                        key={step}
                        className="flex gap-2 text-sm leading-relaxed text-text-primary/95"
                      >
                        <span className="shrink-0 text-emerald-400">✓</span>
                        <span className="text-pretty">{step}</span>
                      </li>
                    ))}
                  </ul>
                </StaticGlass>
              ) : null}
            </div>
          </m.div>
        ) : null}

        {/* Methodology & Timeline */}
        {study.methodology.length > 0 || study.deliverables.length > 0 ? (
          <m.div
            variants={drawerItemVariants}
            custom={prefersReducedMotion}
            className="grid grid-cols-1 gap-6 md:grid-cols-2"
          >
            {study.methodology.length > 0 ? (
              <div className="space-y-3">
                <h4 className="border-b border-white/10 pb-1.5 text-base font-semibold text-balance text-text-primary/90">
                  Methodology
                </h4>
                <ul className="space-y-2">
                  {study.methodology.map((meth) => (
                    <li
                      key={meth}
                      className="flex items-center gap-2 text-sm leading-relaxed text-muted"
                    >
                      <span className="size-1 rounded-full bg-accent/60" />
                      <span className="text-pretty">{meth}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {study.deliverables.length > 0 ? (
              <div className="space-y-3">
                <h4 className="border-b border-white/10 pb-1.5 text-base font-semibold text-balance text-text-primary/90">
                  Key deliverables
                </h4>
                <ul className="space-y-2">
                  {study.deliverables.map((del) => (
                    <li
                      key={del}
                      className="flex items-start gap-2 text-sm leading-relaxed text-text-primary/80"
                    >
                      <FileText
                        size={14}
                        className="mt-1 shrink-0 text-accent"
                      />
                      <span className="text-pretty">{del}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </m.div>
        ) : null}

        {/* CTA / Close */}
        <m.div
          variants={drawerItemVariants}
          custom={prefersReducedMotion}
          className="flex items-center justify-between gap-4 border-t border-white/5 pt-6"
        >
          <LiquidGlassButton
            href={`mailto:${CONTACT_EMAIL}`}
            className="p-optical-pill-3.5 text-sm"
          >
            Request project details ↗
          </LiquidGlassButton>
        </m.div>
      </m.div>
    </BaseDrawer>
  );
}

export default CaseStudyDrawer;
