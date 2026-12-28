// @vitest-environment jsdom
import { Editor } from "@tiptap/core";
import { describe, expect, it } from "vitest";

import { extensions, isSafeLink } from "@/features/editor/extensions";
import { addTag } from "@/features/items/tag-input";

function read(markdown: string) {
  const editor = new Editor({ extensions, content: markdown, contentType: "markdown" });
  const result = { markdown: editor.getMarkdown(), html: editor.getHTML() };
  editor.destroy();
  return result;
}

describe("notes", () => {
  it.each([
    "## Heading",
    "Some **bold** and *italic* and ~~struck~~ text",
    "- one\n- two",
    "1. one\n2. two",
    "> a quote",
    "`code`",
    "[a site](https://example.com)",
    "یادداشت فارسی با **تأکید**",
  ])("keep %j through the editor", (markdown) => {
    expect(read(markdown).markdown.trim()).toBe(markdown);
  });

  it.each([
    '<script>alert(1)</script>',
    '<img src="x" onerror="alert(1)">',
    "[click](javascript:alert(1))",
    '<a href="javascript:alert(1)">click</a>',
    "![tracker](https://example.com/pixel.png)",
    '<iframe src="https://example.com"></iframe>',
  ])("cannot carry %j into the page", (markdown) => {
    const { html } = read(markdown);
    expect(html).not.toMatch(/<script|<img|<iframe|onerror|href="javascript/i);
  });

  it("accepts only web and mail links", () => {
    expect(isSafeLink("https://example.com")).toBe(true);
    expect(isSafeLink("mailto:a@example.com")).toBe(true);
    expect(isSafeLink("javascript:alert(1)")).toBe(false);
    expect(isSafeLink("data:text/html,x")).toBe(false);
  });
});

describe("ordinary text", () => {
  const paragraph = (content: object[]) => ({ type: "doc", content: [{ type: "paragraph", content }] });
  const reload = (content: object[]) => {
    const written = new Editor({ extensions, content: paragraph(content) });
    const read = new Editor({ extensions, content: written.getMarkdown(), contentType: "markdown" });
    const result = read.getJSON().content;
    written.destroy();
    read.destroy();
    return result;
  };

  it.each([
    "## not a heading",
    "- not a list",
    "+ not a list",
    "1. not a list",
    "2) not a list",
    "> not a quote",
    "---",
    "~~~ not code",
    "use <div> tags & **stars**",
    "file_name and [x](y)",
    "`tick",
    "Tom &amp; Jerry",
  ])("%j is saved as written", (text) => {
    expect(reload([{ type: "text", text }])).toMatchObject(
      paragraph([{ type: "text", text }]).content,
    );
  });

  it("stays text after a line break too", () => {
    const content = [{ type: "text", text: "Title" }, { type: "hardBreak" }, { type: "text", text: "---" }];
    expect(reload(content)).toMatchObject(paragraph(content).content);
  });
});

describe("addTag", () => {
  it("trims and ignores blanks and repeats", () => {
    expect(addTag(["Design"], " design ")).toEqual(["Design"]);
    expect(addTag([], "   ")).toEqual([]);
    expect(addTag(["a"], " ب ")).toEqual(["a", "ب"]);
  });
});
