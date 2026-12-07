"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { JSONContent } from "@tiptap/core";
import {
  CalendarDays,
  Feather,
  Maximize2,
  Minimize2,
  PanelLeft,
  Plus,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { CalendarInsightsModal } from "@/components/diary/calendar-insights-modal";
import { TrashModal } from "@/components/diary/trash-modal";
import { DiaryEditor } from "@/components/editor/diary-editor";
import { EntrySidebar } from "@/components/sidebar/entry-sidebar";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { SaveStatusPill } from "@/components/ui/save-status-pill";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { deleteEntryImagesFromStorage } from "@/lib/diary/image-upload";
import { createClient } from "@/lib/supabase/client";
import {
  EMPTY_TIPTAP_DOC,
  type DiaryEntry,
  type MoodOption,
  type SaveStatus,
} from "@/types/diary";

interface DiaryWorkspaceProps {
  initialEntries: DiaryEntry[];
  initialTrashedEntries: DiaryEntry[];
  initialEntryId: string | null;
  userEmail: string;
  userId: string;
}

interface PendingPayload {
  entryId: string;
  title: string;
  content: JSONContent;
  plainText: string;
  mood: MoodOption | null;
}

const AUTOSAVE_DELAY_MS = 1500;

function syncUrlEntryParam(entryId: string | null, mode: "push" | "replace") {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  if (entryId) {
    url.searchParams.set("entry", entryId);
  } else {
    url.searchParams.delete("entry");
  }
  const nextUrl = `${url.pathname}${url.search}${url.hash}`;
  if (mode === "push") {
    window.history.pushState(null, "", nextUrl);
  } else {
    window.history.replaceState(null, "", nextUrl);
  }
}

export function DiaryWorkspace({
  initialEntries,
  initialTrashedEntries,
  initialEntryId,
  userEmail,
  userId,
}: DiaryWorkspaceProps) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [entries, setEntries] = useState<DiaryEntry[]>(initialEntries);
  const [trashedEntries, setTrashedEntries] = useState<DiaryEntry[]>(
    initialTrashedEntries
  );
  const [activeEntryId, setActiveEntryId] = useState<string | null>(
    initialEntryId
  );
  const [selectedMood, setSelectedMood] = useState<MoodOption | null>(null);
  const [isDesktopSidebarOpen, setIsDesktopSidebarOpen] = useState(true);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [isTrashOpen, setIsTrashOpen] = useState(false);
  const [zenMode, setZenMode] = useState(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [isCreating, setIsCreating] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DiaryEntry | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const pendingSaveRef = useRef<PendingPayload | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const savedFadeTimerRef = useRef<number | null>(null);

  const activeEntry = useMemo(
    () => entries.find((entry) => entry.id === activeEntryId) ?? null,
    [entries, activeEntryId]
  );

  // Keep initial URL normalized to the active entry without creating extra history stack entries
  useEffect(() => {
    syncUrlEntryParam(activeEntryId, "replace");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const persistEntry = useCallback(
    async (payload: PendingPayload) => {
      setSaveStatus("saving");
      if (savedFadeTimerRef.current) {
        window.clearTimeout(savedFadeTimerRef.current);
      }

      const updatedAt = new Date().toISOString();
      const { error } = await supabase
        .from("entries")
        .update({
          title: payload.title,
          content: payload.content,
          plain_text: payload.plainText,
          mood: payload.mood,
          updated_at: updatedAt,
        })
        .eq("id", payload.entryId)
        .eq("user_id", userId);

      if (error) {
        setSaveStatus("error");
        return;
      }

      setSaveStatus("saved");
      savedFadeTimerRef.current = window.setTimeout(() => {
        setSaveStatus((current) => (current === "saved" ? "idle" : current));
      }, 2200);
    },
    [supabase, userId]
  );

  const flushPendingSave = useCallback(async () => {
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }

    const pending = pendingSaveRef.current;
    if (!pending) return;

    pendingSaveRef.current = null;
    await persistEntry(pending);
  }, [persistEntry]);

  // Handle Browser Back / Forward navigation for ?entry=<id>
  useEffect(() => {
    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search);
      const urlEntryId = params.get("entry");
      void flushPendingSave().then(() => {
        if (urlEntryId && entries.some((e) => e.id === urlEntryId)) {
          setActiveEntryId(urlEntryId);
        } else {
          setActiveEntryId(entries[0]?.id ?? null);
        }
      });
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [entries, flushPendingSave]);

  const handleEditorChange = useCallback(
    (patch: PendingPayload) => {
      const nowIso = new Date().toISOString();

      setEntries((prev) =>
        prev.map((entry) =>
          entry.id === patch.entryId
            ? {
                ...entry,
                title: patch.title,
                content: patch.content,
                plain_text: patch.plainText,
                mood: patch.mood,
                updated_at: nowIso,
              }
            : entry
        )
      );

      pendingSaveRef.current = patch;
      setSaveStatus("saving");

      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
      }

      saveTimerRef.current = window.setTimeout(() => {
        const currentPending = pendingSaveRef.current;
        pendingSaveRef.current = null;
        saveTimerRef.current = null;
        if (currentPending) {
          void persistEntry(currentPending);
        }
      }, AUTOSAVE_DELAY_MS);
    },
    [persistEntry]
  );

  const handleSelectEntry = useCallback(
    async (id: string) => {
      if (id === activeEntryId) return;
      await flushPendingSave();
      setActiveEntryId(id);
      syncUrlEntryParam(id, "push");
    },
    [activeEntryId, flushPendingSave]
  );

  const handleCreateEntry = useCallback(async () => {
    if (isCreating) return;
    setIsCreating(true);

    try {
      await flushPendingSave();

      const { data, error } = await supabase
        .from("entries")
        .insert({
          user_id: userId,
          title: "",
          content: EMPTY_TIPTAP_DOC,
          plain_text: "",
          mood: null,
        })
        .select("*")
        .single();

      if (error || !data) {
        setSaveStatus("error");
        return;
      }

      const created = data as DiaryEntry;
      setEntries((prev) => [created, ...prev]);
      setActiveEntryId(created.id);
      syncUrlEntryParam(created.id, "push");
      setIsMobileDrawerOpen(false);
    } finally {
      setIsCreating(false);
    }
  }, [flushPendingSave, isCreating, supabase, userId]);

  const handleConfirmDelete = useCallback(async () => {
    if (!deleteTarget || isDeleting) return;
    setIsDeleting(true);

    try {
      if (pendingSaveRef.current?.entryId === deleteTarget.id) {
        if (saveTimerRef.current) {
          window.clearTimeout(saveTimerRef.current);
          saveTimerRef.current = null;
        }
        pendingSaveRef.current = null;
      }

      const deletedAt = new Date().toISOString();
      const { error } = await supabase
        .from("entries")
        .update({ deleted_at: deletedAt })
        .eq("id", deleteTarget.id)
        .eq("user_id", userId);

      if (error) {
        setSaveStatus("error");
        return;
      }

      const movedToTrash: DiaryEntry = {
        ...deleteTarget,
        deleted_at: deletedAt,
      };

      setTrashedEntries((prev) => [movedToTrash, ...prev]);
      setEntries((prev) => {
        const remaining = prev.filter((item) => item.id !== deleteTarget.id);
        if (activeEntryId === deleteTarget.id) {
          const nextId = remaining[0]?.id ?? null;
          setActiveEntryId(nextId);
          syncUrlEntryParam(nextId, "replace");
        }
        return remaining;
      });
      setDeleteTarget(null);
    } finally {
      setIsDeleting(false);
    }
  }, [activeEntryId, deleteTarget, isDeleting, supabase, userId]);

  const handleRestoreEntry = useCallback(
    async (entry: DiaryEntry) => {
      await flushPendingSave();

      const { error } = await supabase
        .from("entries")
        .update({ deleted_at: null })
        .eq("id", entry.id)
        .eq("user_id", userId);

      if (error) {
        setSaveStatus("error");
        return;
      }

      const restored: DiaryEntry = { ...entry, deleted_at: null };
      setTrashedEntries((prev) => prev.filter((item) => item.id !== entry.id));
      setEntries((prev) =>
        [restored, ...prev].sort(
          (a, b) =>
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        )
      );
      setActiveEntryId(restored.id);
      syncUrlEntryParam(restored.id, "push");
      setIsTrashOpen(false);
    },
    [flushPendingSave, supabase, userId]
  );

  const handlePermanentDelete = useCallback(
    async (entry: DiaryEntry) => {
      const { error } = await supabase
        .from("entries")
        .delete()
        .eq("id", entry.id)
        .eq("user_id", userId);

      if (error) {
        setSaveStatus("error");
        return;
      }

      try {
        await deleteEntryImagesFromStorage(userId, entry.id);
      } catch (cleanupError) {
        console.error(
          "Could not remove deleted entry photos from storage.",
          cleanupError
        );
        setSaveStatus("error");
      }

      setTrashedEntries((prev) => prev.filter((item) => item.id !== entry.id));
    },
    [supabase, userId]
  );

  const handleEmptyTrash = useCallback(async () => {
    const ids = trashedEntries.map((item) => item.id);
    if (ids.length === 0) return;

    const { error } = await supabase
      .from("entries")
      .delete()
      .in("id", ids)
      .eq("user_id", userId);

    if (error) {
      setSaveStatus("error");
      return;
    }

    setTrashedEntries([]);
    for (const entry of trashedEntries) {
      try {
        await deleteEntryImagesFromStorage(userId, entry.id);
      } catch (cleanupError) {
        console.error(
          `Could not remove photos for deleted entry ${entry.id} from storage.`,
          cleanupError
        );
        setSaveStatus("error");
      }
    }
  }, [supabase, trashedEntries, userId]);

  const handleFilterMoodFromInsights = useCallback((mood: MoodOption) => {
    setSelectedMood(mood);
    setIsDesktopSidebarOpen(true);
    setIsMobileDrawerOpen(true);
  }, []);

  const handleSignOut = useCallback(async () => {
    await flushPendingSave();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }, [flushPendingSave, router, supabase]);

  // Global keyboard shortcuts: Cmd/Ctrl + \ (Zen Mode), Cmd/Ctrl + Alt + N (New Entry)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;

      if (e.key === "\\") {
        e.preventDefault();
        setZenMode((prev) => !prev);
        return;
      }

      if (e.altKey && e.key.toLowerCase() === "n") {
        e.preventDefault();
        void handleCreateEntry();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleCreateEntry]);

  // Flush pending auto-save on tab hide / unmount
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        void flushPendingSave();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
      if (savedFadeTimerRef.current) window.clearTimeout(savedFadeTimerRef.current);
    };
  }, [flushPendingSave]);

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-paper text-ink">
      {/* Sidebar collapses out in Zen Mode */}
      {!zenMode && (
        <EntrySidebar
          entries={entries}
          activeEntryId={activeEntryId}
          selectedMood={selectedMood}
          trashCount={trashedEntries.length}
          userEmail={userEmail}
          isDesktopOpen={isDesktopSidebarOpen}
          isMobileOpen={isMobileDrawerOpen}
          isCreating={isCreating}
          onSelectEntry={handleSelectEntry}
          onSelectMood={setSelectedMood}
          onCreateEntry={handleCreateEntry}
          onRequestDelete={setDeleteTarget}
          onOpenCalendar={() => setIsCalendarOpen(true)}
          onOpenTrash={() => setIsTrashOpen(true)}
          onCloseMobile={() => setIsMobileDrawerOpen(false)}
          onSignOut={handleSignOut}
        />
      )}

      {/* Main Writing Pane */}
      <main className="relative flex min-w-0 flex-1 flex-col overflow-y-auto">
        {/* Top Bar (fades out cleanly in Zen Mode) */}
        <AnimatePresence initial={false}>
          {!zenMode && (
            <motion.header
              key="workspace-topbar"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="sticky top-0 z-20 flex items-center justify-between border-b border-border/70 bg-paper/85 px-4 py-2.5 backdrop-blur-md sm:px-6"
            >
              <div className="flex items-center gap-2">
                {/* Mobile drawer button */}
                <button
                  type="button"
                  onClick={() => setIsMobileDrawerOpen(true)}
                  aria-label="Open entries"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted transition-colors hover:bg-hover hover:text-ink md:hidden"
                >
                  <PanelLeft className="h-4 w-4" />
                </button>

                {/* Desktop sidebar toggle */}
                <button
                  type="button"
                  onClick={() => setIsDesktopSidebarOpen((prev) => !prev)}
                  aria-label={
                    isDesktopSidebarOpen ? "Collapse sidebar" : "Expand sidebar"
                  }
                  title={
                    isDesktopSidebarOpen ? "Collapse sidebar" : "Expand sidebar"
                  }
                  className="hidden h-8 w-8 items-center justify-center rounded-lg border border-border text-muted transition-colors hover:bg-hover hover:text-ink md:inline-flex"
                >
                  <PanelLeft className="h-4 w-4" />
                </button>

                <SaveStatusPill status={saveStatus} />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCreateEntry}
                  disabled={isCreating}
                  title="New Entry (Ctrl/Cmd + Alt + N)"
                  aria-label="New Entry"
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-transparent px-2.5 text-xs font-medium text-ink transition-colors hover:bg-hover md:hidden"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>New</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsCalendarOpen(true)}
                  title="Calendar, Streaks & Mood Insights"
                  aria-label="Open Calendar & Mood Insights"
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-transparent px-2.5 text-xs font-medium text-muted transition-colors hover:bg-hover hover:text-ink"
                >
                  <CalendarDays className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Insights</span>
                </button>

                <button
                  type="button"
                  onClick={() => setZenMode(true)}
                  title="Zen Focus Mode (Ctrl/Cmd + \)"
                  aria-label="Enter Zen Focus Mode"
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-transparent px-2.5 text-xs font-medium text-muted transition-colors hover:bg-hover hover:text-ink"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Focus</span>
                </button>

                <div className="md:hidden">
                  <ThemeToggle />
                </div>
              </div>
            </motion.header>
          )}
        </AnimatePresence>

        {/* Subtle Floating Exit-Zen Button */}
        <AnimatePresence>
          {zenMode && (
            <motion.div
              key="zen-controls"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22 }}
              className="fixed right-5 top-4 z-30 flex items-center gap-2"
            >
              <SaveStatusPill status={saveStatus} />
              <button
                type="button"
                onClick={() => setZenMode(false)}
                title="Exit Focus Mode (Ctrl/Cmd + \)"
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface/90 px-3 py-1.5 text-xs font-medium text-muted shadow-sm backdrop-blur-md transition-colors hover:text-ink"
              >
                <Minimize2 className="h-3.5 w-3.5" />
                <span>Exit Focus</span>
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Writing Canvas or Empty State */}
        <AnimatePresence mode="wait">
          {activeEntry ? (
            <motion.div
              key={activeEntry.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="flex flex-1 flex-col"
            >
              <DiaryEditor
                entry={activeEntry}
                userId={userId}
                zenMode={zenMode}
                onChange={handleEditorChange}
              />
            </motion.div>
          ) : (
            <motion.div
              key="empty-state"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24 }}
              className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center"
            >
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-border bg-surface text-muted">
                <Feather className="h-5 w-5" />
              </div>
              <h2 className="font-serif text-2xl font-medium text-ink">
                A quiet page awaits
              </h2>
              <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
                Capture a fleeting thought, a daily reflection, or anything worth
                remembering.
              </p>
              <button
                type="button"
                onClick={handleCreateEntry}
                disabled={isCreating}
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-sm font-medium text-paper transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                <Plus className="h-4 w-4" />
                Write your first entry
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Move entry to Trash?"
        description={`"${
          deleteTarget?.title.trim() || "Untitled Entry"
        }" will be moved to Trash, where you can restore it later.`}
        confirmLabel="Move to Trash"
        isConfirming={isDeleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />

      <TrashModal
        open={isTrashOpen}
        entries={trashedEntries}
        onRestore={handleRestoreEntry}
        onPermanentDelete={handlePermanentDelete}
        onEmptyTrash={handleEmptyTrash}
        onClose={() => setIsTrashOpen(false)}
      />

      <CalendarInsightsModal
        open={isCalendarOpen}
        entries={entries}
        onSelectEntry={(id) => void handleSelectEntry(id)}
        onFilterMood={handleFilterMoodFromInsights}
        onClose={() => setIsCalendarOpen(false)}
      />
    </div>
  );
}
