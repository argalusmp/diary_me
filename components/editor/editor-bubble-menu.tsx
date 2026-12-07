"use client";

import type { Editor } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import {
  Bold,
  Heading2,
  Highlighter,
  Italic,
  List,
  Quote,
} from "lucide-react";

interface EditorBubbleMenuProps {
  editor: Editor;
}

export function EditorBubbleMenu({ editor }: EditorBubbleMenuProps) {
  const items = [
    {
      label: "Bold",
      icon: Bold,
      isActive: editor.isActive("bold"),
      action: () => editor.chain().focus().toggleBold().run(),
    },
    {
      label: "Italic",
      icon: Italic,
      isActive: editor.isActive("italic"),
      action: () => editor.chain().focus().toggleItalic().run(),
    },
    {
      label: "Heading",
      icon: Heading2,
      isActive: editor.isActive("heading", { level: 2 }),
      action: () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
    },
    {
      label: "Quote",
      icon: Quote,
      isActive: editor.isActive("blockquote"),
      action: () => editor.chain().focus().toggleBlockquote().run(),
    },
    {
      label: "Highlight",
      icon: Highlighter,
      isActive: editor.isActive("highlight"),
      action: () => editor.chain().focus().toggleHighlight().run(),
    },
    {
      label: "List",
      icon: List,
      isActive: editor.isActive("bulletList"),
      action: () => editor.chain().focus().toggleBulletList().run(),
    },
  ];

  return (
    <BubbleMenu
      editor={editor}
      options={{ placement: "top", offset: 8 }}
      shouldShow={({ state }) => {
        const { from, to } = state.selection;
        return from !== to && !state.selection.empty;
      }}
    >
      <div className="flex items-center gap-0.5 rounded-xl border border-border bg-paper/95 p-1 shadow-lg backdrop-blur-md">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={item.action}
              aria-label={item.label}
              aria-pressed={item.isActive}
              title={item.label}
              className={`inline-flex h-7 w-7 items-center justify-center rounded-lg transition-colors ${
                item.isActive
                  ? "bg-ink text-paper"
                  : "text-muted hover:bg-hover hover:text-ink"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
            </button>
          );
        })}
      </div>
    </BubbleMenu>
  );
}
