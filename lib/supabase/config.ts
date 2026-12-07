/**
 * Checks whether the required Supabase public environment variables are configured
 * with valid, non-placeholder values.
 */
export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!url || !anonKey) {
    return false;
  }

  if (
    url === "https://your-project-ref.supabase.co" ||
    anonKey === "your-supabase-anon-key"
  ) {
    return false;
  }

  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function getSupabaseEnv(): { url: string; anonKey: string } {
  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";

  let url = rawUrl;
  try {
    url = new URL(rawUrl).origin;
  } catch {
    // Keep raw value if URL parsing fails; isSupabaseConfigured handles validation.
  }

  return { url, anonKey };
}
