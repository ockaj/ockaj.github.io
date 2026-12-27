import type { Plugin } from "vite";
import { SCROLL_BUTTONS_CSS } from "./scrollButtonsCss.ts";

const DEV_STYLESHEET_URL = "/@raw-overflow-scroll-buttons.css";
const CSS_TOKEN_REGEX =
  /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\/\*[\s\S]*?\*\/|\s+/g;
const CSS_QUOTE_OR_PUNCT_REGEX =
  /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'| ?([{};,]) ?/g;

function compactRawCss(css: string): string {
  return css
    .replace(CSS_TOKEN_REGEX, (token) => {
      if (token.startsWith('"') || token.startsWith("'")) return token;
      return token.startsWith("/*") ? "" : " ";
    })
    .replace(CSS_QUOTE_OR_PUNCT_REGEX, (match, punct?: string) =>
      punct ? punct : match,
    )
    .trim();
}

export function createRawOverflowCssPlugin(): Plugin {
  const compactedCss = compactRawCss(SCROLL_BUTTONS_CSS);
  let isServe = false;

  return {
    name: "raw-overflow-css",
    configResolved(config) {
      isServe = config.command === "serve";
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url !== DEV_STYLESHEET_URL) {
          next();
          return;
        }
        res.setHeader("Content-Type", "text/css; charset=utf-8");
        res.end(SCROLL_BUTTONS_CSS);
      });
    },
    transformIndexHtml() {
      if (!isServe) return [];
      return [
        {
          tag: "link",
          attrs: { rel: "stylesheet", href: DEV_STYLESHEET_URL },
          injectTo: "head",
        },
      ];
    },
    generateBundle(_options, bundle) {
      if (!compactedCss) return;

      for (const chunk of Object.values(bundle)) {
        if (
          chunk.type === "asset" &&
          chunk.fileName.endsWith(".css") &&
          typeof chunk.source === "string"
        ) {
          chunk.source = `${chunk.source}${compactedCss}`;
          return;
        }
      }
    },
  };
}
