"use client";

import { useState } from "react";
import { TextField } from "@mui/material";
import { authService } from "@/services/authService";
import AuthForm, { AuthLink } from "../_components/AuthForm";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");

  async function sendLink() {
    const { message } = await authService.forgotPassword(email);
    return message; // shown in green
  }

  return (
    <AuthForm
      label="Password reset"
      title="Forgot your password?"
      subtitle="Enter your email and we'll send you a link to reset it."
      submitLabel="Send reset link"
      onSubmit={sendLink}
      footer={
        <>
          Remembered it? <AuthLink href="/login">Back to login</AuthLink>
        </>
      }
    >
      <TextField
        label="Email"
        type="email"
        autoComplete="email"
        autoFocus
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
    </AuthForm>
  );
}
