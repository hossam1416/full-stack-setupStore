"use client";

import { useState } from "react";
import Link from "next/link";
import { Alert, Box, Button, Link as MuiLink, Stack, Typography } from "@mui/material";
import MonoLabel from "@/components/MonoLabel";

// onSubmit can return a success message or throw an error
export default function AuthForm({
  label,
  title,
  subtitle,
  submitLabel,
  onSubmit,
  footer,
  children,
}) {
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    setSubmitting(true);
    try {
      const result = await onSubmit();
      if (typeof result === "string") {
        setMessage(result);
        setSubmitting(false);
      }
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  }

  return (
    <>
      <Box sx={{ mb: 4 }}>
        <MonoLabel color="primary.main">/ {label}</MonoLabel>
        <Typography variant="h3" sx={{ mt: 1, mb: 1, fontSize: { xs: 30, md: 36 } }}>
          {title}
        </Typography>
        {subtitle && <Typography color="text.secondary">{subtitle}</Typography>}
      </Box>

      <Stack component="form" spacing={2.5} onSubmit={handleSubmit}>
        {error && <Alert severity="error">{error}</Alert>}
        {message && <Alert severity="success">{message}</Alert>}

        {children}

        <Button type="submit" variant="contained" size="large" loading={submitting}>
          {submitLabel}
        </Button>
      </Stack>

      {footer && (
        <Typography color="text.secondary" sx={{ mt: 4, textAlign: "center" }}>
          {footer}
        </Typography>
      )}
    </>
  );
}

export function AuthLink({ href, children }) {
  return (
    <MuiLink component={Link} href={href} underline="hover" fontWeight={600}>
      {children}
    </MuiLink>
  );
}
