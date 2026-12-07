"use client";

import { useEffect, useState } from "react";
import { RotateCcw, Trash2, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import {
  formatEntryListDate,
  getEntrySnippet,
} from "@/lib/diary/date-groups";
import { MOOD_OPTIONS, type DiaryEntry } from "@/types/diary";

interface TrashModalProps {
  open: boolean;
  entries: DiaryEntry[];
  onRestore: (entry: DiaryEntry) => Promise<void>;
  onPermanentDelete: (entry: DiaryEntry) => Promise<void>;
  onEmptyTrash: () => Promise<void>;
  onClose: () => void;
}

export function TrashModal({
  open,
  entries,
  onRestore,
  onPermanentDelete,
  onEmptyTrash,
  onClose,
}: TrashModalProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmEmptyAll, setConfirmEmptyAll] = useState(false);
  const [isEmptying, setIsEmptying] = useState(false);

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

  const handleClose = () => {
    setConfirmDeleteId(null);
    setConfirmEmptyAll(false);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="trash-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={handleClose}
            className="fixed inset-0 bg-ink/25 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="relative z-10 flex max-h-[82vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-border bg-paper shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <div>
                <h2
                  id="trash-modal-title"
                  className="font-serif text-xl font-medium text-ink"
                >
                  Recently Deleted
                </h2>
                <p className="mt-0.5 text-xs text-muted">
                  Restore entries back to your diary or delete them permanently.
                </p>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close Trash"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted transition-colors hover:bg-hover hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-5 py-4">
              {entries.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl border border-border bg-surface text-muted">
                    <Trash2 className="h-5 w-5" />
                  </div>
                  <p className="font-serif text-base font-medium text-ink">
                    Trash is empty
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    Removed diary entries will appear here so you can recover them.
                  </p>
                </div>
              ) : (
                <ul className="space-y-2.5">
                  {entries.map((entry) => {
                    const moodMeta = entry.mood
                      ? MOOD_OPTIONS.find((m) => m.value === entry.mood)
                      : null;
                    const isBusy = busyId === entry.id;
                    const isConfirming = confirmDeleteId === entry.id;

                    return (
                      <li
                        key={entry.id}
                        className="rounded-xl border border-border bg-surface p-3.5"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-serif text-sm font-medium text-ink">
                              {entry.title.trim() || "Untitled Entry"}
                            </p>
                            <div className="mt-1 flex items-center gap-1.5 text-[11px] text-muted">
                              <span>
                                Deleted{" "}
                                {entry.deleted_at
                                  ? formatEntryListDate(entry.deleted_at)
                                  : "recently"}
                              </span>
                              {moodMeta && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span
                                    className={`inline-block h-1.5 w-1.5 rounded-full ${moodMeta.dotClass}`}
                                  />
                                  <span>{moodMeta.label}</span>
                                </>
                              )}
                            </div>
                            <p className="mt-1.5 line-clamp-1 text-xs text-muted/90">
                              {getEntrySnippet(entry.plain_text)}
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              type="button"
                              disabled={isBusy || isEmptying}
                              onClick={async () => {
                                setBusyId(entry.id);
                                try {
                                  await onRestore(entry);
                                } finally {
                                  setBusyId(null);
                                }
                              }}
                              title="Restore entry"
                              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-paper px-2.5 text-xs font-medium text-ink transition-colors hover:bg-hover disabled:opacity-50"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              <span>Restore</span>
                            </button>

                            {isConfirming ? (
                              <button
                                type="button"
                                disabled={isBusy || isEmptying}
                                onClick={async () => {
                                  setBusyId(entry.id);
                                  try {
                                    await onPermanentDelete(entry);
                                    setConfirmDeleteId(null);
                                  } finally {
                                    setBusyId(null);
                                  }
                                }}
                                className="inline-flex h-8 items-center rounded-lg bg-red-600 px-2.5 text-xs font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50 dark:bg-red-500"
                              >
                                Confirm
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={isBusy || isEmptying}
                                onClick={() => setConfirmDeleteId(entry.id)}
                                aria-label="Delete permanently"
                                title="Delete permanently"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-paper text-muted transition-colors hover:border-red-500/40 hover:text-red-600 disabled:opacity-50 dark:hover:text-red-400"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Footer */}
            {entries.length > 0 && (
              <div className="flex items-center justify-between border-t border-border bg-surface/60 px-5 py-3">
                <span className="text-xs text-muted">
                  {entries.length} {entries.length === 1 ? "entry" : "entries"} in trash
                </span>

                {confirmEmptyAll ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isEmptying}
                      onClick={() => setConfirmEmptyAll(false)}
                      className="rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium text-muted hover:text-ink"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={isEmptying}
                      onClick={async () => {
                        setIsEmptying(true);
                        try {
                          await onEmptyTrash();
                          setConfirmEmptyAll(false);
                        } finally {
                          setIsEmptying(false);
                        }
                      }}
                      className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:opacity-90 disabled:opacity-50 dark:bg-red-500"
                    >
                      {isEmptying ? "Emptying..." : "Delete all forever"}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmEmptyAll(true)}
                    className="text-xs font-medium text-red-600 transition-opacity hover:opacity-80 dark:text-red-400"
                  >
                    Empty trash
                  </button>
                )}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
