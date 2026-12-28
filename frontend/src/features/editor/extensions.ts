import type { JSONContent, MarkdownRendererHelpers, RenderContext } from "@tiptap/core";
import { Markdown } from "@tiptap/markdown";
import Paragraph from "@tiptap/extension-paragraph";
import StarterKit from "@tiptap/starter-kit";

/** Only web and mail addresses become links; "javascript:" and friends never do. */
export const isSafeLink = (url: string) => /^(https?:\/\/|mailto:)/i.test(url.trim());

/**
 * The Markdown writer escapes characters inside a line but not at its start, so an ordinary
 * line such as "1. of all" would come back as a list. This escapes those openings.
 */
const keepAsText = (line: string) =>
  line
    .replace(/^\s+/, "")
    .replace(/^(#{1,6})(?=\s|$)/, "\\$1")
    .replace(/^([-+=]|~~~)/, "\\$1")
    .replace(/^(\d{1,9})([.)])(?=\s|$)/, "$1\\$2");

// The original writer does not use "this", so it can be called on its own.
const writeParagraph = Paragraph.config.renderMarkdown as (
  node: JSONContent,
  helpers: MarkdownRendererHelpers,
  context: RenderContext,
) => string;

const LiteralParagraph = Paragraph.extend({
  renderMarkdown(node, helpers, context) {
    return writeParagraph(node, helpers, context).split("\n").map(keepAsText).join("\n");
  },
});

/**
 * What a note may contain. Anything outside this list (scripts, images, raw HTML) has
 * nowhere to go, so it is dropped when Markdown is read. Underline is left out because
 * Markdown cannot store it.
 */
export const extensions = [
  StarterKit.configure({
    underline: false,
    paragraph: false,
    heading: { levels: [1, 2, 3] },
    link: {
      openOnClick: false,
      autolink: true,
      isAllowedUri: (url) => isSafeLink(url),
      HTMLAttributes: { target: "_blank", rel: "noopener noreferrer nofollow" },
    },
  }),
  LiteralParagraph,
  Markdown,
];
