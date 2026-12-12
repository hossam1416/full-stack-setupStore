"use client";

import { useState } from "react";
import { Alert, Box, TextField } from "@mui/material";
import { useAuth } from "@/context/AuthContext";
import AuthForm, { AuthLink } from "../_components/AuthForm";
import PasswordField from "@/components/PasswordField";

export default function LoginPage() {
  const { login, notice } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  return (
    <AuthForm
      label="Log in"
      title="Welcome back"
      subtitle="Log in to your setup-store account."
      submitLabel="Log in"
      // On success the (auth) layout sees the new user and redirects.
      onSubmit={() => login(email, password)}
      footer={
        <>
          New to setup-store? <AuthLink href="/register">Create an account</AuthLink>
        </>
      }
    >
      {/* why the user is here: the session expired, or the password changed elsewhere */}
      {notice && <Alert severity="info">{notice}</Alert>}
      <TextField
        label="Email"
        type="email"
        autoComplete="email"
        autoFocus
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <Box>
        <PasswordField
          label="Password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <Box sx={{ textAlign: "right", mt: 1 }}>
          <AuthLink href="/forgot-password">Forgot password?</AuthLink>
        </Box>
      </Box>
    </AuthForm>
  );
}
