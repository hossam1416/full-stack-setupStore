"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { authService } from "@/services/authService";
import AuthForm, { AuthLink } from "../../_components/AuthForm";
import PasswordField from "@/components/PasswordField";

export default function ResetPasswordPage() {
  const { token } = useParams();
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");

  async function resetPassword() {
    if (password !== confirm) throw new Error("Passwords do not match");

    const { message } = await authService.resetPassword(token, password);
    setTimeout(() => router.push("/login"), 2000);
    return `${message}. Taking you to login...`;
  }

  return (
    <AuthForm
      label="Password reset"
      title="Choose a new password"
      subtitle="8 to 72 characters."
      submitLabel="Reset password"
      onSubmit={resetPassword}
      footer={<AuthLink href="/login">Back to login</AuthLink>}
    >
      <PasswordField
        label="New password"
        autoComplete="new-password"
        autoFocus
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <PasswordField
        label="Confirm new password"
        autoComplete="new-password"
        value={confirm}
        onChange={(e) => setConfirm(e.target.value)}
      />
    </AuthForm>
  );
}
