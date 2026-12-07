"use client";

import { useState } from "react";
import { BookOpen, Check, Copy, Database, KeyRound, RefreshCw } from "lucide-react";
import { motion } from "motion/react";
import { ThemeToggle } from "@/components/ui/theme-toggle";

const ENV_SNIPPET = `NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key`;

export function SupabaseSetupScreen() {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(ENV_SNIPPET);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-paper px-5 py-12 text-ink">
      <div className="absolute right-5 top-5">
        <ThemeToggle />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
        className="w-full max-w-xl rounded-2xl border border-border bg-surface p-7 shadow-sm sm:p-9"
      >
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-paper text-ink">
            <BookOpen className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-serif text-2xl font-medium tracking-tight text-ink">
              Paper &amp; Ink Setup
            </h1>
            <p className="text-sm text-muted">
              Connect your Supabase project to start writing privately.
            </p>
          </div>
        </div>

        <div className="space-y-4 text-sm leading-relaxed text-ink/90">
          <div className="rounded-xl border border-border bg-paper p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="inline-flex items-center gap-2 font-medium text-ink">
                <KeyRound className="h-4 w-4 text-muted" />
                1. Configure environment variables
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1 text-xs font-medium text-muted transition-colors hover:bg-hover hover:text-ink"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy
                  </>
                )}
              </button>
            </div>
            <p className="mb-3 text-xs text-muted">
              Copy <code className="rounded bg-surface px-1.5 py-0.5">.env.example</code> to{" "}
              <code className="rounded bg-surface px-1.5 py-0.5">.env.local</code> and fill in
              your Supabase URL and Anon Key.
            </p>
            <pre className="overflow-x-auto rounded-lg border border-border bg-surface p-3 font-mono text-xs text-ink">
              {ENV_SNIPPET}
            </pre>
          </div>

          <div className="rounded-xl border border-border bg-paper p-4">
            <div className="mb-1.5 flex items-center gap-2 font-medium text-ink">
              <Database className="h-4 w-4 text-muted" />
              2. Apply the database schema &amp; RLS policies
            </div>
            <p className="text-xs text-muted">
              Run the SQL in{" "}
              <code className="rounded bg-surface px-1.5 py-0.5 text-ink">
                supabase/schema.sql
              </code>{" "}
              inside your Supabase Dashboard SQL Editor to create the{" "}
              <code className="rounded bg-surface px-1.5 py-0.5 text-ink">entries</code>{" "}
              table, triggers, and Row Level Security policies.
            </p>
          </div>

          <div className="rounded-xl border border-border bg-paper p-4">
            <div className="mb-1.5 flex items-center gap-2 font-medium text-ink">
              <Database className="h-4 w-4 text-muted" />
              3. Enable private photo storage
            </div>
            <p className="text-xs text-muted">
              Run{" "}
              <code className="rounded bg-surface px-1.5 py-0.5 text-ink">
                supabase/storage.sql
              </code>{" "}
              in the same SQL Editor to create the private image bucket and its
              security policies. Photos are limited to 5 MB each and 2 per entry.
            </p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between gap-3 border-t border-border pt-5">
          <p className="text-xs text-muted">
            Restart the dev server after editing <code className="font-mono">.env.local</code>.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center gap-2 rounded-xl bg-ink px-4 py-2 text-xs font-medium text-paper transition-opacity hover:opacity-90"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Reload App
          </button>
        </div>
      </motion.div>
    </div>
  );
}
