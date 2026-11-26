"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { isSupabaseConfigured, supabase } from "@/lib/supabase/client";

export function RecoveryForm({ mode }: { mode: "request" | "reset" }) {
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice("");
    if (!isSupabaseConfigured || !supabase) {
      setNotice("Connect Supabase first to use password recovery.");
      return;
    }
    setBusy(true);
    const data = new FormData(event.currentTarget);
    const result = mode === "request"
      ? await supabase.auth.resetPasswordForEmail(String(data.get("email")), {
          redirectTo: new URL("../reset-password/", window.location.href).toString(),
        })
      : await supabase.auth.updateUser({ password: String(data.get("password")) });
    setBusy(false);
    if (result.error) {
      setNotice(result.error.message);
      return;
    }
    if (mode === "request") setNotice("Check your email for the password reset link.");
    else router.replace("/auth/login?reset=success");
  }

  return (
    <form className="auth-form" onSubmit={submit}>
      {mode === "request" ? (
        <TextField autoComplete="email" label="Email address" name="email" required type="email" />
      ) : (
        <TextField autoComplete="new-password" label="New password" minLength={8} name="password" required type="password" />
      )}
      <Button className="auth-submit" disabled={busy} size="lg" type="submit">
        {busy ? "Please wait…" : mode === "request" ? "Send reset link" : "Save new password"}
        <ArrowRight size={17} aria-hidden="true" />
      </Button>
      {notice ? <p className="auth-notice" role="status">{notice}</p> : null}
    </form>
  );
}
