"use client";

import { useEffect, useState } from "react";
import type { Editor } from "@tiptap/react";
import {
  Bold,
  Heading2,
  Highlighter,
  Italic,
  List,
  Quote,
  Undo2,
  Redo2,
} from "lucide-react";

interface MobileToolbarProps {
  editor: Editor | null;
  visible: boolean;
}

export function MobileToolbar({ editor, visible }: MobileToolbarProps) {
  const [keyboardOffset, setKeyboardOffset] = useState(0);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;

    const updateOffset = () => {
      const offset = Math.max(
        0,
        window.innerHeight - (vv.offsetTop + vv.height)
      );
      setKeyboardOffset(offset);
    };

    updateOffset();
    vv.addEventListener("resize", updateOffset);
    vv.addEventListener("scroll", updateOffset);
    return () => {
      vv.removeEventListener("resize", updateOffset);
      vv.removeEventListener("scroll", updateOffset);
    };
  }, []);

  if (!editor || !visible) {
    return null;
  }

  const actions = [
    {
      label: "Bold",
      icon: Bold,
      active: editor.isActive("bold"),
      run: () => editor.chain().focus().toggleBold().run(),
    },
    {
      label: "Italic",
      icon: Italic,
      active: editor.isActive("italic"),
      run: () => editor.chain().focus().toggleItalic().run(),
    },
    {
      label: "Heading",
      icon: Heading2,
      active: editor.isActive("heading", { level: 2 }),
      run: () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
    },
    {
      label: "Quote",
      icon: Quote,
      active: editor.isActive("blockquote"),
      run: () => editor.chain().focus().toggleBlockquote().run(),
    },
    {
      label: "Highlight",
      icon: Highlighter,
      active: editor.isActive("highlight"),
      run: () => editor.chain().focus().toggleHighlight().run(),
    },
    {
      label: "Bullet List",
      icon: List,
      active: editor.isActive("bulletList"),
      run: () => editor.chain().focus().toggleBulletList().run(),
    },
  ];

  return (
    <div
      style={{ bottom: `${keyboardOffset}px` }}
      className="fixed inset-x-0 z-30 border-t border-border bg-surface/95 px-3 py-1.5 backdrop-blur-md transition-[bottom] duration-150 md:hidden"
    >
      <div className="mx-auto flex max-w-lg items-center justify-between gap-1">
        <div className="flex items-center gap-0.5 overflow-x-auto">
          {actions.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  item.run();
                }}
                aria-label={item.label}
                aria-pressed={item.active}
                className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors ${
                  item.active
                    ? "bg-ink text-paper"
                    : "text-muted active:bg-hover active:text-ink"
                }`}
              >
                <Icon className="h-4 w-4" />
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-0.5 border-l border-border pl-1.5">
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              editor.chain().focus().undo().run();
            }}
            disabled={!editor.can().undo()}
            aria-label="Undo"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted transition-colors active:bg-hover active:text-ink disabled:opacity-30"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              editor.chain().focus().redo().run();
            }}
            disabled={!editor.can().redo()}
            aria-label="Redo"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted transition-colors active:bg-hover active:text-ink disabled:opacity-30"
          >
            <Redo2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
