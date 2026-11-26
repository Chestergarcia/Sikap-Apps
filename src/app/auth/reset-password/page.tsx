import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";
import { RecoveryForm } from "@/components/auth/recovery-form";

export const metadata: Metadata = { title: "Set a new password · Sikap" };

export default function ResetPasswordPage() {
  return (
    <AuthShell mode="login" title="Choose a new password." description="Your new password must be at least 8 characters.">
      <RecoveryForm mode="reset" />
    </AuthShell>
  );
}
