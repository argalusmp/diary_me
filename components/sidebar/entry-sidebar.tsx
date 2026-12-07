"use client";

import { useMemo, useState } from "react";
import {
  CalendarDays,
  Feather,
  LogOut,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import {
  formatEntryListDate,
  getEntrySnippet,
  groupEntriesChronologically,
} from "@/lib/diary/date-groups";
import { MOOD_OPTIONS, type DiaryEntry, type MoodOption } from "@/types/diary";

interface EntrySidebarProps {
  entries: DiaryEntry[];
  activeEntryId: string | null;
  selectedMood: MoodOption | null;
  trashCount: number;
  userEmail: string;
  isDesktopOpen: boolean;
  isMobileOpen: boolean;
  isCreating: boolean;
  onSelectEntry: (id: string) => void;
  onSelectMood: (mood: MoodOption | null) => void;
  onCreateEntry: () => void;
  onRequestDelete: (entry: DiaryEntry) => void;
  onOpenCalendar: () => void;
  onOpenTrash: () => void;
  onCloseMobile: () => void;
  onSignOut: () => void;
}

function SidebarInner({
  entries,
  activeEntryId,
  selectedMood,
  trashCount,
  userEmail,
  isCreating,
  onSelectEntry,
  onSelectMood,
  onCreateEntry,
  onRequestDelete,
  onOpenCalendar,
  onOpenTrash,
  onCloseMobile,
  onSignOut,
  isMobile,
}: Omit<EntrySidebarProps, "isDesktopOpen" | "isMobileOpen"> & {
  isMobile: boolean;
}) {
  const [searchQuery, setSearchQuery] = useState("");

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries.filter((entry) => {
      if (selectedMood && entry.mood !== selectedMood) {
        return false;
      }
      if (!q) return true;
      return (
        entry.title.toLowerCase().includes(q) ||
        entry.plain_text.toLowerCase().includes(q) ||
        (entry.mood?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [entries, searchQuery, selectedMood]);

  const groupedEntries = useMemo(
    () => groupEntriesChronologically(filteredEntries),
    [filteredEntries]
  );

  return (
    <div className="flex h-full w-full flex-col bg-surface text-ink">
      {/* Sidebar Header */}
      <div className="flex items-center justify-between border-b border-border px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-border bg-paper text-ink">
            <Feather className="h-3.5 w-3.5" />
          </div>
          <span className="font-serif text-base font-medium tracking-tight">
            Paper &amp; Ink
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onCreateEntry}
            disabled={isCreating}
            title="New Entry (Ctrl/Cmd + Alt + N)"
            aria-label="New Entry"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-ink px-2.5 text-xs font-medium text-paper transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New</span>
          </button>

          {isMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close entries drawer"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted transition-colors hover:bg-hover hover:text-ink"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Instant Search + Mood Filter */}
      <div className="space-y-2 border-b border-border/60 px-3 py-2.5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search entries..."
            aria-label="Search entries"
            className="w-full rounded-xl border border-border bg-paper py-2 pl-8 pr-8 text-xs text-ink placeholder:text-muted/70 focus:border-ink/30 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-ink"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Mood Filter Chips */}
        <div
          className="flex items-center gap-1 overflow-x-auto pb-0.5"
          role="group"
          aria-label="Filter entries by mood"
        >
          <button
            type="button"
            onClick={() => onSelectMood(null)}
            className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium transition-colors ${
              selectedMood === null
                ? "border-ink/30 bg-paper text-ink"
                : "border-transparent text-muted hover:bg-paper/60 hover:text-ink"
            }`}
          >
            All
          </button>
          {MOOD_OPTIONS.map((option) => {
            const active = selectedMood === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => onSelectMood(active ? null : option.value)}
                aria-pressed={active}
                className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium transition-colors ${
                  active
                    ? "border-ink/30 bg-paper text-ink"
                    : "border-transparent text-muted hover:bg-paper/60 hover:text-ink"
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${option.dotClass}`} />
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Chronological Entry List */}
      <div className="flex-1 overflow-y-auto px-2.5 pb-4 pt-2">
        {groupedEntries.length === 0 ? (
          <div className="px-3 py-10 text-center">
            <p className="text-xs text-muted">
              {searchQuery || selectedMood
                ? "No entries match your current filter."
                : "Your diary is empty. Start a new page."}
            </p>
            {(searchQuery || selectedMood) && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  onSelectMood(null);
                }}
                className="mt-2.5 rounded-lg border border-border bg-paper px-2.5 py-1 text-[11px] font-medium text-ink transition-colors hover:bg-hover"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-5 pt-1">
            {groupedEntries.map((group) => (
              <section key={group.label}>
                <h2 className="mb-1.5 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted/80">
                  {group.label}
                </h2>
                <ul className="space-y-1">
                  {group.entries.map((entry) => {
                    const isActive = entry.id === activeEntryId;
                    const moodMeta = entry.mood
                      ? MOOD_OPTIONS.find((m) => m.value === entry.mood)
                      : null;

                    return (
                      <li key={entry.id} className="group relative">
                        <div
                          onClick={() => {
                            onSelectEntry(entry.id);
                            if (isMobile) onCloseMobile();
                          }}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              onSelectEntry(entry.id);
                              if (isMobile) onCloseMobile();
                            }
                          }}
                          aria-current={isActive ? "page" : undefined}
                          className={`w-full cursor-pointer rounded-xl px-3 py-2.5 pr-9 text-left transition-colors ${
                            isActive
                              ? "bg-paper shadow-2xs ring-1 ring-border"
                              : "hover:bg-hover/70"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate font-serif text-sm font-medium text-ink">
                              {entry.title.trim() || "Untitled Entry"}
                            </span>
                          </div>

                          <div className="mt-1 flex items-center gap-1.5 text-[11px] text-muted">
                            <span className="shrink-0">
                              {formatEntryListDate(entry.created_at)}
                            </span>
                            {moodMeta && (
                              <span
                                title={`Mood: ${moodMeta.label}`}
                                className={`inline-block h-1.5 w-1.5 shrink-0 rounded-full ${moodMeta.dotClass}`}
                              />
                            )}
                            <span aria-hidden="true">·</span>
                            <span className="truncate">
                              {getEntrySnippet(entry.plain_text)}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onRequestDelete(entry);
                          }}
                          aria-label={`Delete ${entry.title.trim() || "Untitled Entry"}`}
                          title="Move to Trash"
                          className="absolute right-2 top-2.5 inline-flex h-6 w-6 items-center justify-center rounded-md text-muted opacity-70 transition-all hover:bg-paper hover:text-red-600 focus-visible:opacity-100 md:opacity-0 md:group-hover:opacity-100 dark:hover:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>

      {/* Calendar & Trash Quick Links */}
      <div className="grid grid-cols-2 gap-1.5 border-t border-border/70 px-3 py-2">
        <button
          type="button"
          onClick={() => {
            onOpenCalendar();
            if (isMobile) onCloseMobile();
          }}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-border bg-paper/70 px-2.5 py-1.5 text-xs font-medium text-muted transition-colors hover:bg-paper hover:text-ink"
        >
          <CalendarDays className="h-3.5 w-3.5" />
          <span>Calendar</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onOpenTrash();
            if (isMobile) onCloseMobile();
          }}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-border bg-paper/70 px-2.5 py-1.5 text-xs font-medium text-muted transition-colors hover:bg-paper hover:text-ink"
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span>Trash{trashCount > 0 ? ` (${trashCount})` : ""}</span>
        </button>
      </div>

      {/* Account & Theme Footer */}
      <div className="flex items-center justify-between gap-2 border-t border-border px-3.5 py-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-medium text-ink/90" title={userEmail}>
            {userEmail || "Personal Journal"}
          </p>
          <p className="text-[10px] text-muted">Private &amp; synced</p>
        </div>

        <div className="flex items-center gap-1.5">
          <ThemeToggle />
          <button
            type="button"
            onClick={onSignOut}
            aria-label="Sign out"
            title="Sign out"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-transparent text-muted transition-colors hover:bg-hover hover:text-ink"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

export function EntrySidebar(props: EntrySidebarProps) {
  const { isDesktopOpen, isMobileOpen, onCloseMobile } = props;

  return (
    <>
      {/* Desktop Collapsible Sidebar */}
      <motion.aside
        initial={false}
        animate={{
          width: isDesktopOpen ? 296 : 0,
          opacity: isDesktopOpen ? 1 : 0,
        }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        aria-hidden={!isDesktopOpen}
        className="hidden h-full shrink-0 overflow-hidden border-r border-border md:flex"
      >
        <div className="h-full w-[296px] shrink-0">
          <SidebarInner {...props} isMobile={false} />
        </div>
      </motion.aside>

      {/* Mobile Slide-Over Drawer */}
      <AnimatePresence>
        {isMobileOpen && (
          <div className="fixed inset-0 z-40 flex md:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={onCloseMobile}
              className="fixed inset-0 bg-ink/25 backdrop-blur-[2px]"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 360, damping: 34 }}
              className="relative z-10 h-full w-[84vw] max-w-[320px] border-r border-border shadow-2xl"
            >
              <SidebarInner {...props} isMobile={true} />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
