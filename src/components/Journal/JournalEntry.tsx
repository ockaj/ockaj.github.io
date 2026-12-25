import { Avatar } from "@base-ui/react/avatar";
import { Clock, ChevronRight, FileText } from "../Icons";
import type { Article } from "../../data/articles";
import { InteractiveGlass } from "../LiquidGlass/Glass";

interface EntryProps {
  article: Article;
  onOpen: (article: Article) => void;
}

function JournalEntry({ article, onOpen }: Readonly<EntryProps>) {
  return (
    <InteractiveGlass
      as="article"
      onClick={() => onOpen(article)}
      roundedClass="rounded-journal"
      className="w-full"
    >
      <div data-no-skeleton="" className="space-y-4 p-5 md:p-6">
        {/* Thumbnail + title */}
        <div className="flex items-center gap-4">
          <Avatar.Root className="relative flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/10 bg-white/5 transition-colors duration-300 group-hover:border-accent/30">
            <Avatar.Fallback className="flex size-full items-center justify-center">
              <FileText size={20} className="text-accent/80" />
            </Avatar.Fallback>
            {article.image ? (
              <Avatar.Image
                keepMounted
                src={article.image}
                alt=""
                width={44}
                height={44}
                className="absolute inset-0 size-full object-cover aria-hidden:invisible"
                loading="lazy"
              />
            ) : null}
          </Avatar.Root>
          <div className="min-w-0 flex-1">
            <h3 className="journal-entry-title block font-display text-xl leading-tight text-balance wrap-anywhere text-text-primary md:text-2xl">
              {article.title}
            </h3>
          </div>
        </div>

        <p className="line-clamp-3 text-base leading-relaxed text-pretty wrap-anywhere text-text-primary/80 transition-colors duration-200 group-hover:text-text-primary">
          {article.excerpt}
        </p>

        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 pt-2">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted tabular-nums transition-colors duration-200 group-hover:text-text-primary/70 xs:gap-x-4">
            <span className="flex items-center gap-1.5 whitespace-nowrap">
              <Clock size={14} className="shrink-0" />
              {article.readTime}
            </span>
            <span className="whitespace-nowrap">{article.date}</span>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpen(article);
            }}
            aria-label={`Read article: ${article.title}`}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 text-sm font-semibold whitespace-nowrap text-accent transition-colors duration-200 group-hover:text-accent/80 focus-visible:rounded-md focus-visible:underline focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none"
          >
            <span>Read</span>
            <ChevronRight
              size={16}
              className="transition-transform duration-300 group-hover:translate-x-0.5"
            />
          </button>
        </div>
      </div>
    </InteractiveGlass>
  );
}

export default JournalEntry;
