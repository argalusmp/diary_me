"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import { Extension, type JSONContent } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import Typography from "@tiptap/extension-typography";
import CharacterCount from "@tiptap/extension-character-count";
import Highlight from "@tiptap/extension-highlight";
import Image from "@tiptap/extension-image";
import CodeBlockLowlight from "@tiptap/extension-code-block-lowlight";
import { Plugin } from "@tiptap/pm/state";
import { common, createLowlight } from "lowlight";
import { AnimatePresence, motion } from "motion/react";
import { Code2, ImagePlus, Trash2 } from "lucide-react";
import { EditorBubbleMenu } from "@/components/editor/editor-bubble-menu";
import { MobileToolbar } from "@/components/editor/mobile-toolbar";
import { MoodSelector } from "@/components/editor/mood-selector";
import { formatFullEntryDate } from "@/lib/diary/date-groups";
import {
  MAX_IMAGES_PER_ENTRY,
  uploadDiaryImage,
} from "@/lib/diary/image-upload";
import { EMPTY_TIPTAP_DOC, type DiaryEntry, type MoodOption } from "@/types/diary";

const lowlight = createLowlight(common);

const CODE_LANGUAGES = [
  { value: "javascript", label: "JavaScript" },
  { value: "typescript", label: "TypeScript" },
  { value: "python", label: "Python" },
  { value: "bash", label: "Bash" },
  { value: "json", label: "JSON" },
  { value: "sql", label: "SQL" },
  { value: "html", label: "HTML" },
  { value: "css", label: "CSS" },
  { value: "java", label: "Java" },
  { value: "go", label: "Go" },
  { value: "rust", label: "Rust" },
  { value: "yaml", label: "YAML" },
];

function countImages(content: JSONContent | undefined): number {
  if (!content) return 0;
  return (
    (content.type === "image" ? 1 : 0) +
    (content.content?.reduce((total, node) => total + countImages(node), 0) ??
      0)
  );
}

interface DiaryEditorProps {
  entry: DiaryEntry;
  userId: string;
  zenMode: boolean;
  onChange: (patch: {
    entryId: string;
    title: string;
    content: JSONContent;
    plainText: string;
    mood: MoodOption | null;
  }) => void;
}

export function DiaryEditor({
  entry,
  userId,
  zenMode,
  onChange,
}: DiaryEditorProps) {
  const [title, setTitle] = useState(entry.title);
  const [mood, setMood] = useState<MoodOption | null>(entry.mood);
  const [isBodyFocused, setIsBodyFocused] = useState(false);
  const [isImageSelected, setIsImageSelected] = useState(false);
  const [imageCount, setImageCount] = useState(countImages(entry.content));
  const [isUploadingImages, setIsUploadingImages] = useState(false);
  const [attachmentMessage, setAttachmentMessage] = useState("");
  const [codeLanguage, setCodeLanguage] = useState("javascript");

  const titleRef = useRef<HTMLTextAreaElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const handleImageLimitReached = useCallback(() => {
    setAttachmentMessage(`An entry can contain at most ${MAX_IMAGES_PER_ENTRY} photos.`);
  }, []);
  const imageLimitExtension = useMemo(
    () =>
      Extension.create({
        name: "imageLimit",
        addProseMirrorPlugins() {
          return [
            new Plugin({
              filterTransaction: (transaction) => {
                if (
                  !transaction.docChanged ||
                  countImages(transaction.doc.toJSON()) <= MAX_IMAGES_PER_ENTRY
                ) {
                  return true;
                }

                handleImageLimitReached();
                return false;
              },
            }),
          ];
        },
      }),
    [handleImageLimitReached]
  );
  const latestMetaRef = useRef({
    entryId: entry.id,
    title: entry.title,
    mood: entry.mood,
  });

  useEffect(() => {
    latestMetaRef.current = {
      entryId: entry.id,
      title,
      mood,
    };
  }, [entry.id, title, mood]);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3],
        },
        codeBlock: false,
      }),
      CodeBlockLowlight.configure({ lowlight }),
      Image,
      imageLimitExtension,
      Placeholder.configure({
        placeholder: "Begin writing your thoughts...",
      }),
      Typography,
      CharacterCount,
      Highlight,
    ],
    content: entry.content ?? EMPTY_TIPTAP_DOC,
    editorProps: {
      attributes: {
        class: "diary-prose text-[1.075rem] sm:text-[1.125rem]",
        "aria-label": "Diary entry body",
      },
    },
    onFocus: () => {
      setIsBodyFocused(true);
    },
    onBlur: () => {
      setIsBodyFocused(false);
    },
    onSelectionUpdate: ({ editor: currentEditor }) => {
      setIsImageSelected(currentEditor.isActive("image"));
    },
    onUpdate: ({ editor: currentEditor }) => {
      const json = currentEditor.getJSON();
      const plainText = currentEditor.getText({ blockSeparator: "\n" });
      setImageCount(countImages(json));
      onChange({
        entryId: latestMetaRef.current.entryId,
        title: latestMetaRef.current.title,
        content: json,
        plainText,
        mood: latestMetaRef.current.mood,
      });
    },
  });

  // Auto-resize title textarea whenever title changes
  useEffect(() => {
    const el = titleRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [title]);

  const handleTitleChange = (nextTitle: string) => {
    setTitle(nextTitle);
    const json = editor?.getJSON() ?? entry.content ?? EMPTY_TIPTAP_DOC;
    const plainText =
      editor?.getText({ blockSeparator: "\n" }) ?? entry.plain_text;

    onChange({
      entryId: entry.id,
      title: nextTitle,
      content: json,
      plainText,
      mood,
    });
  };

  const handleMoodChange = (nextMood: MoodOption | null) => {
    setMood(nextMood);
    const json = editor?.getJSON() ?? entry.content ?? EMPTY_TIPTAP_DOC;
    const plainText =
      editor?.getText({ blockSeparator: "\n" }) ?? entry.plain_text;

    onChange({
      entryId: entry.id,
      title,
      content: json,
      plainText,
      mood: nextMood,
    });
  };

  const handleTitleKeyDown = (e: ReactKeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      editor?.commands.focus("start");
    }
  };

  const handleImageSelection = async (files: FileList | null) => {
    if (!files || !editor) return;

    const selectedFiles = Array.from(files);
    const availableSlots = MAX_IMAGES_PER_ENTRY - countImages(editor.getJSON());
    if (selectedFiles.length > availableSlots) {
      setAttachmentMessage(`You can add ${availableSlots} more photo${availableSlots === 1 ? "" : "s"} to this entry.`);
      return;
    }

    setAttachmentMessage("");
    setIsUploadingImages(true);
    try {
      for (const file of selectedFiles) {
        const src = await uploadDiaryImage(file, userId, entry.id);
        if (editor.isDestroyed) return;
        editor.chain().focus().setImage({ src, alt: file.name }).run();
      }
    } catch (error) {
      setAttachmentMessage(
        error instanceof Error ? error.message : "Could not upload the selected photo."
      );
    } finally {
      setIsUploadingImages(false);
    }
  };

  const insertCodeBlock = () => {
    if (!editor) return;
    editor
      .chain()
      .focus()
      .toggleCodeBlock({ language: codeLanguage })
      .run();
  };

  const wordCount = editor?.storage.characterCount?.words?.() ?? 0;
  const charCount = editor?.storage.characterCount?.characters?.() ?? 0;
  const readingMinutes = Math.max(1, Math.ceil(wordCount / 200));

  return (
    <div className="relative flex flex-1 flex-col">
      <div
        className={`mx-auto w-full max-w-[68ch] flex-1 px-5 pb-28 sm:px-8 ${
          zenMode ? "pt-12 sm:pt-20" : "pt-6 sm:pt-12"
        }`}
      >
        <AnimatePresence initial={false}>
          {!zenMode && (
            <motion.div
              key="entry-meta"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22 }}
              className="mb-5 space-y-3 overflow-hidden"
            >
              <p className="text-xs font-medium tracking-wide text-muted">
                {formatFullEntryDate(entry.created_at)}
              </p>
              <MoodSelector value={mood} onChange={handleMoodChange} />
            </motion.div>
          )}
        </AnimatePresence>

        <textarea
          ref={titleRef}
          rows={1}
          value={title}
          onChange={(e) => handleTitleChange(e.target.value)}
          onKeyDown={handleTitleKeyDown}
          placeholder="Untitled Entry"
          aria-label="Entry title"
          className="mb-5 w-full resize-none overflow-hidden bg-transparent font-serif text-3xl font-medium leading-tight tracking-tight text-ink placeholder:text-muted/45 focus:outline-none sm:text-[2.25rem]"
        />

        <div className="mb-5 flex flex-wrap items-center gap-2 border-y border-border/70 py-2.5">
          <input
            ref={imageInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            multiple
            className="hidden"
            aria-label="Choose photos"
            onChange={(event) => {
              void handleImageSelection(event.target.files);
              event.target.value = "";
            }}
          />
          <button
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => imageInputRef.current?.click()}
            disabled={!editor || isUploadingImages || imageCount >= MAX_IMAGES_PER_ENTRY}
            aria-label={`Add photo (${imageCount} of ${MAX_IMAGES_PER_ENTRY})`}
            title={`Add photo (${imageCount}/${MAX_IMAGES_PER_ENTRY}, max 5 MB each)`}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border px-2.5 text-xs font-medium text-muted transition-colors hover:bg-hover hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ImagePlus className="h-3.5 w-3.5" />
            <span>{isUploadingImages ? "Uploading..." : `Photo ${imageCount}/${MAX_IMAGES_PER_ENTRY}`}</span>
          </button>
          {isImageSelected && (
            <button
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => editor?.chain().focus().deleteSelection().run()}
              aria-label="Remove selected photo"
              title="Remove selected photo"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border px-2.5 text-xs font-medium text-muted transition-colors hover:bg-hover hover:text-red-600"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Remove photo</span>
            </button>
          )}
          <span className="hidden h-5 border-l border-border sm:inline-block" />
          <label className="sr-only" htmlFor={`code-language-${entry.id}`}>
            Code language
          </label>
          <select
            id={`code-language-${entry.id}`}
            value={codeLanguage}
            onChange={(event) => setCodeLanguage(event.target.value)}
            className="h-8 rounded-lg border border-border bg-paper px-2 text-xs text-muted focus:outline-none focus:ring-1 focus:ring-ink/30"
          >
            {CODE_LANGUAGES.map((language) => (
              <option key={language.value} value={language.value}>
                {language.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onClick={insertCodeBlock}
            disabled={!editor}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border px-2.5 text-xs font-medium text-muted transition-colors hover:bg-hover hover:text-ink disabled:opacity-50"
            title="Insert a syntax-highlighted code block"
          >
            <Code2 className="h-3.5 w-3.5" />
            <span>Code</span>
          </button>
          {attachmentMessage && (
            <p role="status" className="basis-full text-xs text-red-600 dark:text-red-400">
              {attachmentMessage}
            </p>
          )}
        </div>

        {editor && <EditorBubbleMenu editor={editor} />}

        <EditorContent editor={editor} />
      </div>

      <AnimatePresence initial={false}>
        {!zenMode && (
          <motion.footer
            key="editor-footer"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.2 }}
            className="mx-auto flex w-full max-w-[68ch] items-center justify-between border-t border-border/70 px-5 py-3.5 text-xs text-muted sm:px-8"
          >
            <div className="flex items-center gap-3">
              <span>
                {wordCount} {wordCount === 1 ? "word" : "words"}
              </span>
              <span aria-hidden="true">·</span>
              <span>{charCount} chars</span>
              {wordCount > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>~{readingMinutes} min read</span>
                </>
              )}
            </div>
            <span className="hidden text-[11px] text-muted/75 sm:inline">
              Markdown shortcuts enabled
            </span>
          </motion.footer>
        )}
      </AnimatePresence>

      <MobileToolbar editor={editor} visible={isBodyFocused} />
    </div>
  );
}
