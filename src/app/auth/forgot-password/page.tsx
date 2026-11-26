import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";
import { RecoveryForm } from "@/components/auth/recovery-form";

export const metadata: Metadata = { title: "Forgot password · Sikap" };

export default function ForgotPasswordPage() {
  return (
    <AuthShell mode="login" title="Reset your password." description="We’ll send a secure link to your email address.">
      <RecoveryForm mode="request" />
    </AuthShell>
  );
}
