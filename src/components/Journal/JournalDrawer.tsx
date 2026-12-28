import { BookOpen, MessageSquare } from "../Icons";
import type { Article } from "../../data/articles";
import { LiquidGlassButton } from "../LiquidGlass/Button";
import BaseDrawer from "../BaseDrawer";
import { CONTACT_EMAIL } from "../../constants/contact";
import { mdxComponents } from "../../utils/mdxComponents";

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
  return (
    <BaseDrawer
      open={open && article !== null}
      title={article?.title ?? ""}
      icon={<BookOpen size={14} className="text-accent" />}
      onClose={onClose}
      maxWidthClass="max-w-4xl"
      hashId={article ? `article-${article.id}` : "article"}
      onExitComplete={onExitComplete}
    >
      {article ? (
        <div
          data-drawer-scroll=""
          className="flex-1 touch-pan-y space-y-8 overflow-y-auto overscroll-contain px-6 pt-safe-6 pb-safe-6 select-text md:px-8 md:pt-7 md:pb-8"
        >
          <div className="space-y-3">
            <div className="space-y-2 pr-14">
              <p className="font-display text-lg leading-snug tracking-tight text-accent/90 italic md:text-xl">
                {article.subtitle}
              </p>

              <h2
                aria-hidden="true"
                className="font-display text-2xl text-balance text-text-primary md:text-3xl"
              >
                {article.title}
              </h2>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/8 pt-2 text-sm text-muted tabular-nums">
              <span>By Ondrej Michal Očkaj</span>
              <span className="text-muted/85">
                {article.date} &middot; {article.readTime}
              </span>
            </div>
          </div>

          <div className="markdown-prose text-base leading-relaxed text-text-primary/90">
            <article.Content components={mdxComponents} />
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-white/8 pt-6">
            <LiquidGlassButton
              variant="tinted"
              blur={false}
              href={`mailto:${CONTACT_EMAIL}?subject=Regarding Article: ${encodeURIComponent(article.title)}`}
              className="p-optical-pill-3.5 text-sm pill-icon-start"
            >
              <MessageSquare size={16} />
              Discuss this thought piece
            </LiquidGlassButton>
          </div>
        </div>
      ) : null}
    </BaseDrawer>
  );
}

export default JournalDrawer;
