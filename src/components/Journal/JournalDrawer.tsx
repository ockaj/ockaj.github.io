import { m } from "motion/react";
import { BookOpen, MessageSquare } from "../Icons";
import type { Article } from "../../data/articles";
import { LiquidGlassButton } from "../LiquidGlass/Button";
import BaseDrawer from "../BaseDrawer";
import {
  drawerContentVariants,
  drawerItemVariants,
} from "../../utils/motionVariants";
import { CONTACT_EMAIL } from "../../constants/contact";
import { mdxComponents } from "../../utils/mdxComponents";
import { usePrefersReducedMotion } from "../../hooks/useMediaQuery";

interface DrawerProps {
  open: boolean;
  article: Article | null;
  onClose: () => void;
  onExitComplete?: () => void;
}

function JournalDrawer({
  open,
  article,
  onClose,
  onExitComplete,
}: Readonly<DrawerProps>) {
  const prefersReducedMotion = usePrefersReducedMotion();

  if (!article) return null;

  return (
    <BaseDrawer
      open={open}
      title="Journal Entry"
      icon={<BookOpen size={14} className="text-accent" />}
      onClose={onClose}
      maxWidthClass="max-w-4xl"
      hashId={`article-${article.id}`}
      onExitComplete={onExitComplete}
    >
      <m.div
        variants={drawerContentVariants}
        initial="hidden"
        animate="visible"
        custom={prefersReducedMotion}
        className="flex-1 touch-pan-y space-y-8 overflow-y-auto overscroll-contain p-6 pb-safe-6 select-text md:p-8 md:pb-8"
      >
        <m.div
          variants={drawerItemVariants}
          custom={prefersReducedMotion}
          className="space-y-3"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
            <span className="font-display text-lg leading-snug tracking-tight text-accent/90 italic md:text-xl">
              {article.subtitle}
            </span>
            <span className="text-muted tabular-nums">{article.date}</span>
          </div>

          <h2 className="font-display text-2xl text-balance text-text-primary md:text-3xl">
            {article.title}
          </h2>

          <div className="flex items-center justify-between gap-2 border-t border-white/8 pt-2 text-sm text-muted tabular-nums">
            <span>By Ondrej Michal Očkaj</span>
            <span className="text-muted/85">{article.readTime}</span>
          </div>
        </m.div>

        <m.div
          variants={drawerItemVariants}
          custom={prefersReducedMotion}
          className="markdown-prose text-base leading-relaxed text-text-primary/90"
        >
          <article.Content components={mdxComponents} />
        </m.div>

        <m.div
          variants={drawerItemVariants}
          custom={prefersReducedMotion}
          className="flex items-center justify-between gap-4 border-t border-white/8 pt-6"
        >
          <LiquidGlassButton
            href={`mailto:${CONTACT_EMAIL}?subject=Regarding Article: ${encodeURIComponent(article.title)}`}
            className="p-optical-pill-3.5 text-sm pill-icon-end"
          >
            Discuss this thought piece
            <MessageSquare size={16} />
          </LiquidGlassButton>
        </m.div>
      </m.div>
    </BaseDrawer>
  );
}

export default JournalDrawer;
