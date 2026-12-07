"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Flame,
  Sparkles,
  Trophy,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import {
  calculateWritingStreaks,
  formatEntryListDate,
  getEntrySnippet,
  toLocalDateKey,
} from "@/lib/diary/date-groups";
import { MOOD_OPTIONS, type DiaryEntry, type MoodOption } from "@/types/diary";

interface CalendarInsightsModalProps {
  open: boolean;
  entries: DiaryEntry[];
  onSelectEntry: (entryId: string) => void;
  onFilterMood: (mood: MoodOption) => void;
  onClose: () => void;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function CalendarInsightsModal({
  open,
  entries,
  onSelectEntry,
  onFilterMood,
  onClose,
}: CalendarInsightsModalProps) {
  const [viewDate, setViewDate] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDayKey, setSelectedDayKey] = useState<string | null>(() =>
    toLocalDateKey(new Date())
  );

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  const streaks = useMemo(() => calculateWritingStreaks(entries), [entries]);

  const entriesByDay = useMemo(() => {
    const map = new Map<string, DiaryEntry[]>();
    for (const entry of entries) {
      const key = toLocalDateKey(entry.created_at);
      const list = map.get(key);
      if (list) {
        list.push(entry);
      } else {
        map.set(key, [entry]);
      }
    }
    return map;
  }, [entries]);

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const todayKey = toLocalDateKey(new Date());

  const monthLabel = useMemo(
    () =>
      new Intl.DateTimeFormat("en-US", {
        month: "long",
        year: "numeric",
      }).format(viewDate),
    [viewDate]
  );

  const calendarCells = useMemo(() => {
    const firstDayOfWeek = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<{ day: number | null; key: string }> = [];

    for (let i = 0; i < firstDayOfWeek; i++) {
      cells.push({ day: null, key: `empty-start-${i}` });
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const dateKey = `${year}-${String(month + 1).padStart(2, "0")}-${String(
        day
      ).padStart(2, "0")}`;
      cells.push({ day, key: dateKey });
    }

    return cells;
  }, [year, month]);

  const monthEntries = useMemo(
    () =>
      entries.filter((entry) => {
        const d = new Date(entry.created_at);
        return d.getFullYear() === year && d.getMonth() === month;
      }),
    [entries, year, month]
  );

  const moodCounts = useMemo(() => {
    const counts = new Map<MoodOption, number>();
    for (const opt of MOOD_OPTIONS) {
      counts.set(opt.value, 0);
    }
    for (const entry of monthEntries) {
      if (entry.mood) {
        counts.set(entry.mood, (counts.get(entry.mood) ?? 0) + 1);
      }
    }
    const maxCount = Math.max(1, ...Array.from(counts.values()));
    return { counts, maxCount };
  }, [monthEntries]);

  const selectedDayEntries = selectedDayKey
    ? entriesByDay.get(selectedDayKey) ?? []
    : [];

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="calendar-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-ink/25 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="relative z-10 flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-border bg-paper shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <div>
                <h2
                  id="calendar-modal-title"
                  className="font-serif text-xl font-medium text-ink"
                >
                  Journal Rhythm &amp; Moods
                </h2>
                <p className="mt-0.5 text-xs text-muted">
                  Your writing streaks, calendar archive, and monthly reflections.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Calendar Insights"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted transition-colors hover:bg-hover hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
              {/* Streak & Summary Cards */}
              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-xl border border-border bg-surface p-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted">
                    <Flame className="h-3.5 w-3.5 text-orange-500" />
                    <span>Current Streak</span>
                  </div>
                  <p className="mt-1 font-serif text-2xl font-medium text-ink">
                    {streaks.currentStreak}{" "}
                    <span className="font-sans text-xs font-normal text-muted">
                      {streaks.currentStreak === 1 ? "day" : "days"}
                    </span>
                  </p>
                </div>

                <div className="rounded-xl border border-border bg-surface p-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted">
                    <Trophy className="h-3.5 w-3.5 text-amber-500" />
                    <span>Longest Streak</span>
                  </div>
                  <p className="mt-1 font-serif text-2xl font-medium text-ink">
                    {streaks.longestStreak}{" "}
                    <span className="font-sans text-xs font-normal text-muted">
                      {streaks.longestStreak === 1 ? "day" : "days"}
                    </span>
                  </p>
                </div>

                <div className="rounded-xl border border-border bg-surface p-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted">
                    <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
                    <span>Total Pages</span>
                  </div>
                  <p className="mt-1 font-serif text-2xl font-medium text-ink">
                    {entries.length}{" "}
                    <span className="font-sans text-xs font-normal text-muted">
                      ({streaks.activeDays}d)
                    </span>
                  </p>
                </div>
              </div>

              {/* Monthly Calendar */}
              <div className="rounded-xl border border-border bg-surface p-4">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="font-serif text-base font-medium text-ink">
                    {monthLabel}
                  </h3>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        setViewDate(new Date(year, month - 1, 1))
                      }
                      aria-label="Previous month"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border bg-paper text-muted transition-colors hover:bg-hover hover:text-ink"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const now = new Date();
                        setViewDate(new Date(now.getFullYear(), now.getMonth(), 1));
                        setSelectedDayKey(toLocalDateKey(now));
                      }}
                      className="rounded-lg border border-border bg-paper px-2.5 py-1 text-[11px] font-medium text-muted transition-colors hover:bg-hover hover:text-ink"
                    >
                      Today
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setViewDate(new Date(year, month + 1, 1))
                      }
                      aria-label="Next month"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border bg-paper text-muted transition-colors hover:bg-hover hover:text-ink"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-muted">
                  {WEEKDAYS.map((dayName) => (
                    <div key={dayName} className="py-1">
                      {dayName}
                    </div>
                  ))}
                </div>

                <div className="mt-1 grid grid-cols-7 gap-1">
                  {calendarCells.map((cell) => {
                    if (cell.day === null) {
                      return <div key={cell.key} className="h-10" />;
                    }

                    const dayEntries = entriesByDay.get(cell.key) ?? [];
                    const hasEntries = dayEntries.length > 0;
                    const isSelected = selectedDayKey === cell.key;
                    const isToday = todayKey === cell.key;
                    const primaryMood = dayEntries.find((e) => e.mood)?.mood;
                    const moodDot = primaryMood
                      ? MOOD_OPTIONS.find((m) => m.value === primaryMood)
                          ?.dotClass
                      : "bg-ink/70";

                    return (
                      <button
                        key={cell.key}
                        type="button"
                        onClick={() => setSelectedDayKey(cell.key)}
                        className={`relative flex h-10 flex-col items-center justify-center rounded-lg text-xs transition-colors ${
                          isSelected
                            ? "bg-ink font-medium text-paper"
                            : hasEntries
                              ? "bg-paper font-medium text-ink ring-1 ring-border hover:bg-hover"
                              : "text-muted hover:bg-paper/60"
                        } ${isToday && !isSelected ? "ring-1 ring-ink/50" : ""}`}
                      >
                        <span>{cell.day}</span>
                        {hasEntries && (
                          <span
                            className={`mt-0.5 h-1.5 w-1.5 rounded-full ${
                              isSelected ? "bg-paper" : moodDot
                            }`}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Selected Date Entries */}
                {selectedDayKey && (
                  <div className="mt-3.5 border-t border-border pt-3">
                    {selectedDayEntries.length === 0 ? (
                      <p className="text-center text-xs text-muted">
                        No entries written on {selectedDayKey}.
                      </p>
                    ) : (
                      <div className="space-y-1.5">
                        <p className="text-[11px] font-medium uppercase tracking-wider text-muted">
                          {selectedDayEntries.length}{" "}
                          {selectedDayEntries.length === 1 ? "entry" : "entries"}{" "}
                          on {selectedDayKey}
                        </p>
                        {selectedDayEntries.map((entry) => (
                          <button
                            key={entry.id}
                            type="button"
                            onClick={() => {
                              onSelectEntry(entry.id);
                              onClose();
                            }}
                            className="flex w-full items-center justify-between gap-2 rounded-lg border border-border bg-paper px-3 py-2 text-left transition-colors hover:bg-hover"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-serif text-sm font-medium text-ink">
                                {entry.title.trim() || "Untitled Entry"}
                              </p>
                              <p className="truncate text-[11px] text-muted">
                                {formatEntryListDate(entry.created_at)} ·{" "}
                                {getEntrySnippet(entry.plain_text)}
                              </p>
                            </div>
                            <span className="shrink-0 text-[11px] font-medium text-muted">
                              Open →
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Monthly Mood Distribution */}
              <div className="rounded-xl border border-border bg-surface p-4">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="font-serif text-base font-medium text-ink">
                    Moods in {monthLabel}
                  </h3>
                  <span className="text-[11px] text-muted">
                    {monthEntries.length}{" "}
                    {monthEntries.length === 1 ? "entry" : "entries"}
                  </span>
                </div>

                <div className="space-y-2">
                  {MOOD_OPTIONS.map((opt) => {
                    const count = moodCounts.counts.get(opt.value) ?? 0;
                    const widthPct =
                      count === 0
                        ? 0
                        : Math.max(8, (count / moodCounts.maxCount) * 100);

                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          onFilterMood(opt.value);
                          onClose();
                        }}
                        className="group flex w-full items-center gap-3 rounded-lg px-1 py-1 text-left transition-colors hover:bg-paper/70"
                      >
                        <div className="flex w-24 shrink-0 items-center gap-2 text-xs text-ink">
                          <span
                            className={`h-2 w-2 rounded-full ${opt.dotClass}`}
                          />
                          <span>{opt.label}</span>
                        </div>
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-paper">
                          <div
                            style={{ width: `${widthPct}%` }}
                            className={`h-full rounded-full transition-all duration-300 ${opt.dotClass}`}
                          />
                        </div>
                        <span className="w-6 text-right text-xs font-medium text-muted group-hover:text-ink">
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
