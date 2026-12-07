"use client";

import { AlertCircle, Check, Loader2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type { SaveStatus } from "@/types/diary";

interface SaveStatusPillProps {
  status: SaveStatus;
}

export function SaveStatusPill({ status }: SaveStatusPillProps) {
  return (
    <AnimatePresence mode="wait">
      {status !== "idle" && (
        <motion.div
          key={status}
          initial={{ opacity: 0, y: -3, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -3, scale: 0.96 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          role="status"
          aria-live="polite"
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${
            status === "error"
              ? "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300"
              : "border-border bg-surface text-muted"
          }`}
        >
          {status === "saving" && (
            <>
              <Loader2 className="h-3 w-3 animate-spin" />
              <span>Saving...</span>
            </>
          )}
          {status === "saved" && (
            <>
              <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
              <span>Saved</span>
            </>
          )}
          {status === "error" && (
            <>
              <AlertCircle className="h-3 w-3" />
              <span>Save failed</span>
            </>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
