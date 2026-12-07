import type { DiaryEntry } from "@/types/diary";

export interface EntryGroup {
  label: string;
  entries: DiaryEntry[];
}

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

export function getEntryGroupLabel(dateString: string, now = new Date()): string {
  const date = new Date(dateString);
  const entryDay = startOfDay(date);
  const today = startOfDay(now);
  const yesterday = today - 24 * 60 * 60 * 1000;

  if (entryDay === today) {
    return "Today";
  }

  if (entryDay === yesterday) {
    return "Yesterday";
  }

  if (
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth()
  ) {
    return "This Month";
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
  }).format(date);
}

export function groupEntriesChronologically(entries: DiaryEntry[]): EntryGroup[] {
  const groups = new Map<string, DiaryEntry[]>();
  const now = new Date();

  for (const entry of entries) {
    const label = getEntryGroupLabel(entry.created_at, now);
    const existing = groups.get(label);
    if (existing) {
      existing.push(entry);
    } else {
      groups.set(label, [entry]);
    }
  }

  return Array.from(groups.entries()).map(([label, groupedEntries]) => ({
    label,
    entries: groupedEntries,
  }));
}

export function formatEntryListDate(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const isToday = startOfDay(date) === startOfDay(now);

  if (isToday) {
    return new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      minute: "2-digit",
    }).format(date);
  }

  const sameYear = date.getFullYear() === now.getFullYear();
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" }),
  }).format(date);
}

export function formatFullEntryDate(dateString: string): string {
  const date = new Date(dateString);
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function getEntrySnippet(plainText: string): string {
  const normalized = plainText.replace(/\s+/g, " ").trim();
  if (!normalized) {
    return "No additional text";
  }
  return normalized.length > 90 ? `${normalized.slice(0, 90)}…` : normalized;
}

export function toLocalDateKey(dateInput: Date | string): string {
  const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function calculateWritingStreaks(entries: DiaryEntry[]): {
  currentStreak: number;
  longestStreak: number;
  activeDays: number;
} {
  if (entries.length === 0) {
    return { currentStreak: 0, longestStreak: 0, activeDays: 0 };
  }

  const daySet = new Set<number>();
  for (const entry of entries) {
    const d = new Date(entry.created_at);
    daySet.add(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime());
  }

  const sortedDays = Array.from(daySet).sort((a, b) => a - b);
  const oneDayMs = 24 * 60 * 60 * 1000;

  let longestStreak = 1;
  let running = 1;
  for (let i = 1; i < sortedDays.length; i++) {
    if (Math.round((sortedDays[i] - sortedDays[i - 1]) / oneDayMs) === 1) {
      running += 1;
      if (running > longestStreak) longestStreak = running;
    } else {
      running = 1;
    }
  }

  const now = new Date();
  const todayMs = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  ).getTime();
  const yesterdayMs = todayMs - oneDayMs;

  let currentStreak = 0;
  let cursor = daySet.has(todayMs)
    ? todayMs
    : daySet.has(yesterdayMs)
      ? yesterdayMs
      : null;

  while (cursor !== null && daySet.has(cursor)) {
    currentStreak += 1;
    cursor -= oneDayMs;
  }

  return {
    currentStreak,
    longestStreak,
    activeDays: daySet.size,
  };
}
