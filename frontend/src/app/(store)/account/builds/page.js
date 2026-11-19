"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Alert, Box, Button, Skeleton, Typography } from "@mui/material";
import { useApi } from "@/hooks/useApi";
import { buildService } from "@/services/buildService";
import MonoLabel from "@/components/MonoLabel";
import BuildCard from "./_components/BuildCard";

// /account/builds: the PC builds the user saved from the builder, newest first.
export default function SavedBuildsPage() {
  const { data, loading, error } = useApi(() => buildService.list());
  const [deletedIds, setDeletedIds] = useState([]);
  const [deleteError, setDeleteError] = useState("");

  if (error) return <Alert severity="error">We couldn&apos;t load your builds. Try again.</Alert>;

  if (loading) {
    return (
      <Box sx={{ display: "grid", gap: 2 }}>
        {Array.from({ length: 2 }, (_, i) => (
          <Skeleton key={i} variant="rounded" height={420} />
        ))}
      </Box>
    );
  }

  const builds = data.filter((build) => !deletedIds.includes(build._id));

  async function remove(id) {
    setDeleteError("");
    try {
      await buildService.remove(id);
      setDeletedIds((ids) => [...ids, id]);
    } catch (err) {
      setDeleteError(err.message);
    }
  }

  if (builds.length === 0) return <EmptyState />;

  return (
    <Box sx={{ display: "grid", gap: 2 }}>
      {deleteError && <Alert severity="error">{deleteError}</Alert>}
      {/* a deleted build fades out, the ones below slide up */}
      <AnimatePresence initial={false}>
        {builds.map((build) => (
          <motion.div
            key={build._id}
            layout
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.2 }}
          >
            <BuildCard build={build} onDelete={() => remove(build._id)} />
          </motion.div>
        ))}
      </AnimatePresence>
    </Box>
  );
}

function EmptyState() {
  return (
    <Box
      sx={{
        border: 1,
        borderColor: "divider",
        borderRadius: 1,
        bgcolor: "background.paper",
        p: { xs: 3, md: 5 },
      }}
    >
      <MonoLabel color="primary.main">/ No saved builds</MonoLabel>
      <Typography variant="h5" sx={{ mt: 1, mb: 1 }}>
        You haven&apos;t saved a build yet
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 3, maxWidth: 480 }}>
        Pick your parts in the PC builder, or let it suggest a build from a few questions, then save
        it to find it here.
      </Typography>
      <Button component={Link} href="/builder" variant="contained">
        Open the PC builder
      </Button>
    </Box>
  );
}
