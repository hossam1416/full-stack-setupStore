"use client";

import { useState } from "react";
import { Alert, Box, Button, TextField, Typography } from "@mui/material";
import { useAuth } from "@/context/AuthContext";
import { userService } from "@/services/userService";
import PasswordField from "@/components/PasswordField";
import { HAIRLINE } from "@/theme/patterns";

// /account: edit the username, and change the password. The email is shown but locked.
export default function ProfilePage() {
  return (
    <Box sx={{ display: "grid", gap: 3 }}>
      <BasicInfo />
      <ChangePassword />
    </Box>
  );
}

function BasicInfo() {
  const { user, updateUser } = useAuth();
  const [username, setUsername] = useState(user?.username ?? "");

  const changed = username.trim() !== user?.username;

  async function save() {
    const updated = await userService.updateProfile({ username });
    // keep fields the update doesn't return (createdAt...)
    updateUser((current) => ({ ...current, ...updated }));
    setUsername(updated.username);
    return "Your details were saved.";
  }

  return (
    <FormPanel
      title="Basic information"
      submitLabel="Save changes"
      disabled={!changed || !username.trim()}
      onSubmit={save}
    >
      <Box sx={{ display: "grid", gridTemplateColumns: { sm: "1fr 1fr" }, gap: 2 }}>
        <TextField
          label="Username"
          autoComplete="username"
          required
          value={username}
          onChange={(e) => setUsername(e.target.value)}
        />
        <TextField
          label="Email"
          type="email"
          value={user?.email ?? ""}
          disabled
          helperText="Your email can't be changed"
        />
      </Box>
    </FormPanel>
  );
}

const EMPTY_PASSWORDS = { current: "", next: "", confirm: "" };

function ChangePassword() {
  const [values, setValues] = useState(EMPTY_PASSWORDS);
  const [errors, setErrors] = useState({});

  const field = (name) => ({
    value: values[name],
    onChange: (e) => {
      setValues({ ...values, [name]: e.target.value });
      setErrors({ ...errors, [name]: undefined });
    },
    error: Boolean(errors[name]),
    helperText: errors[name],
  });

  async function save() {
    // Same rules as the backend, checked here so the user sees them under the field
    const found = {};
    if (values.next.length < 8) found.next = "At least 8 characters";
    else if (values.next.length > 72) found.next = "At most 72 characters";
    if (values.confirm !== values.next) found.confirm = "Doesn't match the new password";
    setErrors(found);
    if (Object.keys(found).length) return null;

    await userService.updatePassword(values.current, values.next);
    setValues(EMPTY_PASSWORDS);
    return "Your password was changed.";
  }

  return (
    <FormPanel
      title="Password"
      subtitle="You'll stay logged in here. Every other device will be logged out."
      submitLabel="Change password"
      disabled={!values.current || !values.next || !values.confirm}
      onSubmit={save}
    >
      <Box sx={{ display: "grid", gridTemplateColumns: { sm: "1fr 1fr" }, gap: 2 }}>
        <PasswordField
          label="Current password"
          autoComplete="current-password"
          sx={{ gridColumn: { sm: "1 / -1" } }}
          {...field("current")}
        />
        <PasswordField label="New password" autoComplete="new-password" {...field("next")} />
        <PasswordField
          label="Confirm new password"
          autoComplete="new-password"
          {...field("confirm")}
        />
      </Box>
    </FormPanel>
  );
}

// A bordered form with a numbered title and its own message line.
// onSubmit: throw an Error -> red message; return a string -> green message;
// return null -> nothing (e.g. the fields show their own errors).
function FormPanel({ title, subtitle, submitLabel, disabled, onSubmit, children }) {
  const [status, setStatus] = useState({ submitting: false, error: "", message: "" });

  async function handleSubmit(e) {
    e.preventDefault();
    setStatus({ submitting: true, error: "", message: "" });
    try {
      const message = await onSubmit();
      setStatus({ submitting: false, error: "", message: message ?? "" });
    } catch (err) {
      setStatus({ submitting: false, error: err.message, message: "" });
    }
  }

  return (
    <Box
      component="form"
      onSubmit={handleSubmit}
      noValidate
      sx={{ border: 1, borderColor: "divider", borderRadius: 1, bgcolor: "background.paper" }}
    >
      <Box sx={{ p: 3, borderBottom: HAIRLINE }}>
        <Typography variant="h5">{title}</Typography>
        {subtitle && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            {subtitle}
          </Typography>
        )}
      </Box>

      <Box sx={{ p: 3, display: "grid", gap: 2 }}>
        {status.error && <Alert severity="error">{status.error}</Alert>}
        {status.message && <Alert severity="success">{status.message}</Alert>}
        {children}
        <Box>
          <Button type="submit" variant="contained" disabled={disabled} loading={status.submitting}>
            {submitLabel}
          </Button>
        </Box>
      </Box>
    </Box>
  );
}
