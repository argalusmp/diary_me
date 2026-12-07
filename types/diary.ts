import type { JSONContent } from "@tiptap/core";

export type MoodOption =
  | "Calm"
  | "Grateful"
  | "Reflective"
  | "Energized"
  | "Heavy";

export const MOOD_OPTIONS: ReadonlyArray<{
  value: MoodOption;
  label: string;
  dotClass: string;
}> = [
  { value: "Calm", label: "Calm", dotClass: "bg-emerald-600/75 dark:bg-emerald-400/75" },
  { value: "Grateful", label: "Grateful", dotClass: "bg-amber-600/75 dark:bg-amber-400/75" },
  { value: "Reflective", label: "Reflective", dotClass: "bg-indigo-600/75 dark:bg-indigo-400/75" },
  { value: "Energized", label: "Energized", dotClass: "bg-orange-600/75 dark:bg-orange-400/75" },
  { value: "Heavy", label: "Heavy", dotClass: "bg-stone-500/80 dark:bg-stone-400/75" },
];

export const EMPTY_TIPTAP_DOC: JSONContent = {
  type: "doc",
  content: [{ type: "paragraph" }],
};

export interface DiaryEntry {
  id: string;
  user_id: string;
  title: string;
  content: JSONContent;
  plain_text: string;
  mood: MoodOption | null;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
}

export type SaveStatus = "idle" | "saving" | "saved" | "error";
