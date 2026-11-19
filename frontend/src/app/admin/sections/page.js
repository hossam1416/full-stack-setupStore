"use client";

import { useState } from "react";
import { Alert, Box, Button, IconButton, Skeleton, Tooltip, Typography } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined";
import { useApi } from "@/hooks/useApi";
import { sectionService } from "@/services/sectionService";
import { categoryService } from "@/services/categoryService";
import MonoLabel from "@/components/MonoLabel";
import { FONTS } from "@/theme/theme";
import { HAIRLINE } from "@/theme/patterns";
import ConfirmDialog from "../_components/ConfirmDialog";
import SectionForm from "./_components/SectionForm";

// /admin/sections: the top level of the shop (PC Parts, Prebuilt PCs, Furniture...).
export default function AdminSectionsPage() {
  // bumping `version` loads the list again (after add / edit / delete)
  const [version, setVersion] = useState(0);
  const reload = () => setVersion((v) => v + 1);

  const { data, error } = useApi(
    () => Promise.all([sectionService.list(), categoryService.list()]),
    [version],
  );

  // editing: null = closed, "new" = add form, a section = edit form
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  if (error) return <Alert severity="error">{error.message}</Alert>;

  const [sections, categories] = data ?? [[], []];
  const categoryCount = (section) =>
    categories.filter((c) => c.section?._id === section._id).length;

  return (
    <Box sx={{ display: "grid", gap: 3 }}>
      <Box
        sx={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "flex-end",
          justifyContent: "space-between",
          gap: 2,
        }}
      >
        <Box>
          <MonoLabel color="primary.main">/ Sections</MonoLabel>
          <Typography variant="h2" sx={{ fontSize: { xs: 28, md: 36 }, mt: 0.5 }}>
            Sections
          </Typography>
          <Typography color="text.secondary">
            The top level of the shop. Each category belongs to one section.
          </Typography>
        </Box>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => setEditing("new")}>
          Add section
        </Button>
      </Box>

      {!data ? (
        <Skeleton variant="rounded" height={240} />
      ) : sections.length === 0 ? (
        <Typography color="text.secondary">No sections yet. Add the first one.</Typography>
      ) : (
        <Box
          sx={{ border: 1, borderColor: "divider", borderRadius: 1, bgcolor: "background.paper" }}
        >
          {sections.map((section) => (
            <Box
              key={section._id}
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr auto", md: "40px 1fr 140px auto" },
                alignItems: "center",
                gap: 2,
                p: 2,
                "& + &": { borderTop: HAIRLINE },
              }}
            >
              <Typography
                sx={{ fontFamily: FONTS.mono, display: { xs: "none", md: "block" } }}
                color="text.secondary"
              >
                {section.order}
              </Typography>
              <Box sx={{ minWidth: 0 }}>
                <Typography fontWeight={600}>{section.name}</Typography>
                <Typography variant="body2" color="text.secondary" noWrap>
                  {section.description || "No description"}
                </Typography>
              </Box>
              <MonoLabel sx={{ display: { xs: "none", md: "block" } }}>
                {categoryCount(section)} categories
              </MonoLabel>
              <Box sx={{ display: "flex" }}>
                <Tooltip title="Edit">
                  <IconButton onClick={() => setEditing(section)}>
                    <EditOutlinedIcon />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Delete">
                  <IconButton onClick={() => setDeleting(section)}>
                    <DeleteOutlineOutlinedIcon />
                  </IconButton>
                </Tooltip>
              </Box>
            </Box>
          ))}
        </Box>
      )}

      {editing && (
        <SectionForm
          section={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            reload();
          }}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleting)}
        title={`Delete ${deleting?.name}?`}
        text="Only an empty section can be deleted: move or delete its categories first."
        onConfirm={async () => {
          await sectionService.remove(deleting._id);
          reload();
        }}
        onClose={() => setDeleting(null)}
      />
    </Box>
  );
}
