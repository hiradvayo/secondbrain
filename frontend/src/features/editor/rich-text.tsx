"use client";

import { EditorContent, useEditor } from "@tiptap/react";

import { extensions } from "./extensions";

/** Shows stored Markdown through the same rules as the editor, so nothing else can render. */
export function RichText({ markdown }: { markdown: string }) {
  const editor = useEditor(
    {
      extensions,
      content: markdown,
      contentType: "markdown",
      editable: false,
      immediatelyRender: false,
      editorProps: { attributes: { class: "rich-text" } },
    },
    [markdown],
  );
  return <EditorContent editor={editor} />;
}
