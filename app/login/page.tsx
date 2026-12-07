import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";
import { SupabaseSetupScreen } from "@/components/setup/supabase-setup-screen";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = {
  title: "Sign In",
};

export default function LoginPage() {
  if (!isSupabaseConfigured()) {
    return <SupabaseSetupScreen />;
  }

  return <AuthForm mode="login" />;
}
