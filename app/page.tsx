import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { DiaryWorkspace } from "@/components/diary/diary-workspace";
import { SupabaseSetupScreen } from "@/components/setup/supabase-setup-screen";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import type { DiaryEntry } from "@/types/diary";

function DiarySkeleton() {
  return (
    <div className="flex h-dvh w-full bg-paper text-ink">
      <div className="hidden w-[292px] shrink-0 border-r border-border bg-surface p-4 md:block">
        <div className="mb-6 h-8 w-36 animate-pulse rounded-lg bg-border/60" />
        <div className="mb-4 h-9 w-full animate-pulse rounded-xl bg-border/50" />
        <div className="space-y-3">
          <div className="h-14 w-full animate-pulse rounded-xl bg-border/40" />
          <div className="h-14 w-full animate-pulse rounded-xl bg-border/40" />
          <div className="h-14 w-full animate-pulse rounded-xl bg-border/40" />
        </div>
      </div>
      <div className="flex flex-1 flex-col items-center px-6 pt-20">
        <div className="w-full max-w-[68ch] space-y-5">
          <div className="h-4 w-48 animate-pulse rounded bg-border/50" />
          <div className="h-10 w-72 animate-pulse rounded bg-border/60" />
          <div className="space-y-3 pt-4">
            <div className="h-4 w-full animate-pulse rounded bg-border/40" />
            <div className="h-4 w-5/6 animate-pulse rounded bg-border/40" />
            <div className="h-4 w-2/3 animate-pulse rounded bg-border/40" />
          </div>
        </div>
      </div>
    </div>
  );
}

async function DiaryLoader({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<{ entry?: string | string[] }>;
}) {
  await connection();
  const [resolvedSearchParams, supabase] = await Promise.all([
    searchParamsPromise,
    createClient(),
  ]);
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: allEntries, error } = await supabase
    .from("entries")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper px-6 text-ink">
        <div className="max-w-md rounded-2xl border border-border bg-surface p-6 text-center">
          <h1 className="font-serif text-xl font-medium">
            Could not load your diary
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-muted">
            {error.message}. Make sure you have run{" "}
            <code className="rounded bg-paper px-1.5 py-0.5 font-mono text-ink">
              supabase/schema.sql
            </code>{" "}
            in your Supabase SQL Editor.
          </p>
        </div>
      </div>
    );
  }

  const rows = (allEntries as DiaryEntry[]) ?? [];
  const activeEntries = rows.filter((entry) => entry.deleted_at === null);
  const trashedEntries = rows
    .filter((entry) => entry.deleted_at !== null)
    .sort((a, b) => {
      const timeA = a.deleted_at ? new Date(a.deleted_at).getTime() : 0;
      const timeB = b.deleted_at ? new Date(b.deleted_at).getTime() : 0;
      return timeB - timeA;
    });

  const requestedEntryId =
    typeof resolvedSearchParams.entry === "string"
      ? resolvedSearchParams.entry
      : null;
  const initialEntryId =
    requestedEntryId && activeEntries.some((e) => e.id === requestedEntryId)
      ? requestedEntryId
      : activeEntries[0]?.id ?? null;

  return (
    <DiaryWorkspace
      initialEntries={activeEntries}
      initialTrashedEntries={trashedEntries}
      initialEntryId={initialEntryId}
      userEmail={user.email ?? ""}
      userId={user.id}
    />
  );
}

export default function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ entry?: string | string[] }>;
}) {
  if (!isSupabaseConfigured()) {
    return <SupabaseSetupScreen />;
  }

  return (
    <Suspense fallback={<DiarySkeleton />}>
      <DiaryLoader searchParamsPromise={searchParams} />
    </Suspense>
  );
}
