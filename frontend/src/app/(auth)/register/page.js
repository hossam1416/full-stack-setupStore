"use client";

import { useState } from "react";
import { TextField } from "@mui/material";
import { useAuth } from "@/context/AuthContext";
import AuthForm, { AuthLink } from "../_components/AuthForm";
import PasswordField from "@/components/PasswordField";

export default function RegisterPage() {
  const { register } = useAuth();
  const [form, setForm] = useState({ username: "", email: "", password: "" });

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  return (
    <AuthForm
      label="Sign up"
      title="Create your account"
      subtitle="It takes less than a minute."
      submitLabel="Create account"
      // The backend logs the new user in right away, so the layout sends them to the dashboard.
      onSubmit={() => register(form.username, form.email, form.password)}
      footer={
        <>
          Already have an account? <AuthLink href="/login">Log in</AuthLink>
        </>
      }
    >
      <TextField
        label="Name"
        autoComplete="name"
        autoFocus
        required
        value={form.username}
        onChange={update("username")}
      />
      <TextField
        label="Email"
        type="email"
        autoComplete="email"
        required
        value={form.email}
        onChange={update("email")}
      />
      <PasswordField
        label="Password"
        autoComplete="new-password"
        helperText="8 to 72 characters"
        value={form.password}
        onChange={update("password")}
      />
    </AuthForm>
  );
}
