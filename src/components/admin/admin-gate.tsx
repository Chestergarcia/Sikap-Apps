"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { isSupabaseConfigured, supabase } from "@/lib/supabase/client";

export function AdminGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [allowed, setAllowed] = useState(!isSupabaseConfigured);
  const [denied, setDenied] = useState(false);
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    void (async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) { router.replace("/auth/login"); return; }
      const { data: role } = await supabase.from("user_roles").select("role").eq("user_id", auth.user.id).maybeSingle();
      if (role?.role === "admin" || role?.role === "moderator") setAllowed(true);
      else setDenied(true);
    })();
  }, [router]);
  if (denied) return <main className="auth-loading">You do not have permission to view this page.</main>;
  if (!allowed) return <main className="auth-loading">Checking admin access…</main>;
  return children;
}
