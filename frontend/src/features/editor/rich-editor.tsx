"use client";

import { type Editor, EditorContent, useEditor, useEditorState } from "@tiptap/react";
import {
  Bold,
  Code,
  Heading2,
  Heading3,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Redo2,
  SquareCode,
  Strikethrough,
  TextQuote,
  Undo2,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

import { extensions, isSafeLink } from "./extensions";

const tools = [
  { key: "bold", icon: Bold, mark: "bold", run: (e: Editor) => e.chain().focus().toggleBold() },
  { key: "italic", icon: Italic, mark: "italic", run: (e: Editor) => e.chain().focus().toggleItalic() },
  { key: "strike", icon: Strikethrough, mark: "strike", run: (e: Editor) => e.chain().focus().toggleStrike() },
  { key: "heading2", icon: Heading2, mark: "heading", level: 2, run: (e: Editor) => e.chain().focus().toggleHeading({ level: 2 }) },
  { key: "heading3", icon: Heading3, mark: "heading", level: 3, run: (e: Editor) => e.chain().focus().toggleHeading({ level: 3 }) },
  { key: "bulletList", icon: List, mark: "bulletList", run: (e: Editor) => e.chain().focus().toggleBulletList() },
  { key: "orderedList", icon: ListOrdered, mark: "orderedList", run: (e: Editor) => e.chain().focus().toggleOrderedList() },
  { key: "quote", icon: TextQuote, mark: "blockquote", run: (e: Editor) => e.chain().focus().toggleBlockquote() },
  { key: "code", icon: Code, mark: "code", run: (e: Editor) => e.chain().focus().toggleCode() },
  { key: "codeBlock", icon: SquareCode, mark: "codeBlock", run: (e: Editor) => e.chain().focus().toggleCodeBlock() },
] as const;

/** A document-style editor that reads and writes Markdown. */
export function RichEditor({
  value,
  onChange,
}: {
  value: string;
  onChange: (markdown: string) => void;
}) {
  const t = useTranslations("editor");
  const editor = useEditor({
    extensions,
    content: value,
    contentType: "markdown",
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: "rich-text min-h-72 px-4 py-3 outline-none",
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": t("label"),
      },
    },
    onUpdate: ({ editor }) => onChange(editor.getMarkdown()),
  });

  return (
    <div className="rounded-xl border bg-card focus-within:border-ring">
      {editor && <Toolbar editor={editor} />}
      <EditorContent editor={editor} />
    </div>
  );
}

function Toolbar({ editor }: { editor: Editor }) {
  const t = useTranslations("editor");
  const [address, setAddress] = useState<string | null>(null);
  const active = useEditorState({
    editor,
    selector: ({ editor }) =>
      Object.fromEntries(
        tools.map((tool) => [
          tool.key,
          editor.isActive(tool.mark, "level" in tool ? { level: tool.level } : {}),
        ]),
      ),
  });

  const applyLink = () => {
    const url = (address ?? "").trim();
    const href = url && !/^[a-z][a-z0-9+.-]*:/i.test(url) ? `https://${url}` : url;
    if (isSafeLink(href)) editor.chain().focus().extendMarkRange("link").setLink({ href }).run();
    setAddress(null);
  };

  return (
    <div className="border-b p-1">
      <div className="flex flex-wrap gap-0.5">
        {tools.map(({ key, icon: Icon, run }) => (
          <Button
            key={key}
            type="button"
            variant="ghost"
            size="icon"
            aria-label={t(key)}
            aria-pressed={active[key]}
            title={t(key)}
            className={cn(active[key] && "bg-accent")}
            onClick={() => run(editor).run()}
          >
            <Icon aria-hidden />
          </Button>
        ))}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={t("link")}
          title={t("link")}
          onClick={() => setAddress(editor.getAttributes("link").href ?? "")}
        >
          <LinkIcon aria-hidden />
        </Button>
        <Button type="button" variant="ghost" size="icon" aria-label={t("undo")} title={t("undo")} onClick={() => editor.chain().focus().undo().run()}>
          <Undo2 aria-hidden className="rtl:-scale-x-100" />
        </Button>
        <Button type="button" variant="ghost" size="icon" aria-label={t("redo")} title={t("redo")} onClick={() => editor.chain().focus().redo().run()}>
          <Redo2 aria-hidden className="rtl:-scale-x-100" />
        </Button>
      </div>
      {address !== null && (
        <div className="flex flex-wrap gap-2 p-1">
          <Input
            autoFocus
            dir="ltr"
            aria-label={t("linkAddress")}
            placeholder="https://"
            value={address}
            onChange={(event) => setAddress(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                applyLink();
              }
              if (event.key === "Escape") setAddress(null);
            }}
            className="min-w-0 flex-1"
          />
          <Button type="button" onClick={applyLink}>
            {t("apply")}
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              editor.chain().focus().extendMarkRange("link").unsetLink().run();
              setAddress(null);
            }}
          >
            {t("removeLink")}
          </Button>
        </div>
      )}
    </div>
  );
}
