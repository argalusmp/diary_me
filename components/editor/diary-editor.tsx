"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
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
import { ImagePlus, Trash2 } from "lucide-react";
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

  const titleRef = useRef<HTMLTextAreaElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const editorRef = useRef<Editor | null>(null);
  const uploadImages = useCallback(
    async (files: File[]) => {
      const currentEditor = editorRef.current;
      if (!files.length || !currentEditor) return;

      const availableSlots = Math.max(
        0,
        MAX_IMAGES_PER_ENTRY - countImages(currentEditor.getJSON())
      );
      if (files.length > availableSlots) {
        setAttachmentMessage(
          `You can add ${availableSlots} more photo${availableSlots === 1 ? "" : "s"} to this entry.`
        );
        return;
      }

      setAttachmentMessage("");
      setIsUploadingImages(true);
      try {
        for (const file of files) {
          const src = await uploadDiaryImage(file, userId, entry.id);
          if (currentEditor.isDestroyed) return;
          currentEditor.chain().focus().setImage({ src, alt: file.name }).run();
        }
      } catch (error) {
        setAttachmentMessage(
          error instanceof Error
            ? error.message
            : "Could not upload the selected photo."
        );
      } finally {
        setIsUploadingImages(false);
      }
    },
    [entry.id, userId]
  );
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
      handlePaste: (_view, event) => {
        const pastedImages = Array.from(event.clipboardData?.items ?? [])
          .filter((item) => item.kind === "file" && item.type.startsWith("image/"))
          .map((item) => item.getAsFile())
          .filter((file): file is File => file !== null);

        if (pastedImages.length === 0) return false;
        event.preventDefault();
        void uploadImages(pastedImages);
        return true;
      },
    },
    onCreate: ({ editor: currentEditor }) => {
      editorRef.current = currentEditor;
    },
    onDestroy: () => {
      editorRef.current = null;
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
        <div className="mb-5 flex items-start justify-between gap-4">
          <AnimatePresence initial={false}>
            {!zenMode && (
              <motion.div
                key="entry-meta"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.22 }}
                className="min-w-0 flex-1 space-y-3 overflow-hidden"
              >
                <p className="text-xs font-medium tracking-wide text-muted">
                  {formatFullEntryDate(entry.created_at)}
                </p>
                <MoodSelector value={mood} onChange={handleMoodChange} />
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex shrink-0 flex-col items-end gap-1">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => imageInputRef.current?.click()}
                disabled={
                  !editor ||
                  isUploadingImages ||
                  imageCount >= MAX_IMAGES_PER_ENTRY
                }
                aria-busy={isUploadingImages}
                aria-label={`Add photo (${imageCount} of ${MAX_IMAGES_PER_ENTRY})`}
                title={
                  isUploadingImages
                    ? "Uploading photo..."
                    : `Add photo (${imageCount}/${MAX_IMAGES_PER_ENTRY}, max 5 MB each)`
                }
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border px-2 text-xs font-medium text-muted transition-colors hover:bg-hover hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ImagePlus className="h-3.5 w-3.5" />
                <span>
                  {imageCount}/{MAX_IMAGES_PER_ENTRY}
                </span>
              </button>
              {isImageSelected && (
                <button
                  type="button"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => editor?.chain().focus().deleteSelection().run()}
                  aria-label="Remove selected photo"
                  title="Remove selected photo"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted transition-colors hover:bg-hover hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
              <input
                ref={imageInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                multiple
                className="hidden"
                aria-label="Choose photos"
                onChange={(event) => {
                  void uploadImages(Array.from(event.target.files ?? []));
                  event.target.value = "";
                }}
              />
            </div>
            {(isUploadingImages || attachmentMessage) && (
              <p
                role="status"
                className="max-w-56 text-right text-xs text-red-600 dark:text-red-400"
              >
                {isUploadingImages ? "Uploading photo..." : attachmentMessage}
              </p>
            )}
          </div>
        </div>

        <textarea
          ref={titleRef}
          rows={1}
          value={title}
          onChange={(e) => handleTitleChange(e.target.value)}
          onKeyDown={handleTitleKeyDown}
          placeholder="Untitled Entry"
          aria-label="Entry title"
          className="mb-4 w-full resize-none overflow-hidden bg-transparent font-serif text-3xl font-medium leading-tight tracking-tight text-ink placeholder:text-muted/45 focus:outline-none sm:text-[2.25rem]"
        />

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
