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
import { BUILDER_SLOTS } from "@/utils/builderSlots";
import { HAIRLINE } from "@/theme/patterns";
import ConfirmDialog from "../_components/ConfirmDialog";
import CategoryForm from "./_components/CategoryForm";

const slotLabel = (key) => BUILDER_SLOTS.find((s) => s.key === key)?.label;

// /admin/categories: every category, grouped by section.
export default function AdminCategoriesPage() {
  // bumping `version` loads the list again (after add / edit / delete)
  const [version, setVersion] = useState(0);
  const reload = () => setVersion((v) => v + 1);

  const { data, error } = useApi(
    () => Promise.all([sectionService.list(), categoryService.list()]),
    [version],
  );

  // editing: null = closed, "new" = add form, a category = edit form
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  if (error) return <Alert severity="error">{error.message}</Alert>;

  const [sections, categories] = data ?? [[], []];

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
          <MonoLabel color="primary.main">/ Categories</MonoLabel>
          <Typography variant="h2" sx={{ fontSize: { xs: 28, md: 36 }, mt: 0.5 }}>
            Categories
          </Typography>
          <Typography color="text.secondary">
            Each category defines the specifications its products fill in.
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => setEditing("new")}
          disabled={sections.length === 0}
        >
          Add category
        </Button>
      </Box>

      {!data ? (
        <Skeleton variant="rounded" height={320} />
      ) : sections.length === 0 ? (
        <Alert severity="info">Add a section first: every category belongs to one.</Alert>
      ) : (
        sections.map((section) => (
          <SectionGroup
            key={section._id}
            section={section}
            categories={categories.filter((c) => c.section?._id === section._id)}
            onEdit={setEditing}
            onDelete={setDeleting}
          />
        ))
      )}

      {editing && (
        <CategoryForm
          category={editing === "new" ? null : editing}
          sections={sections}
          categories={categories}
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
        text="Only a category without products can be deleted."
        onConfirm={async () => {
          await categoryService.remove(deleting._id);
          reload();
        }}
        onClose={() => setDeleting(null)}
      />
    </Box>
  );
}

// / PC PARTS
//   Processors      builder: CPU     7 specs     [edit] [delete]
function SectionGroup({ section, categories, onEdit, onDelete }) {
  return (
    <Box sx={{ border: 1, borderColor: "divider", borderRadius: 1, bgcolor: "background.paper" }}>
      <Box sx={{ px: 2, py: 1.5, borderBottom: HAIRLINE }}>
        <MonoLabel color="primary.main">/ {section.name}</MonoLabel>
      </Box>

      {categories.length === 0 && (
        <Typography color="text.secondary" sx={{ p: 2 }}>
          No categories in this section.
        </Typography>
      )}

      {categories.map((category) => (
        <Box
          key={category._id}
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr auto", md: "1fr 160px 100px auto" },
            alignItems: "center",
            gap: 2,
            px: 2,
            py: 1.5,
            "& + &": { borderTop: HAIRLINE },
          }}
        >
          <Typography fontWeight={600}>{category.name}</Typography>
          <MonoLabel
            color={category.builderSlot ? "primary.main" : "text.disabled"}
            sx={{ display: { xs: "none", md: "block" } }}
          >
            {category.builderSlot ? `builder: ${slotLabel(category.builderSlot)}` : "—"}
          </MonoLabel>
          <MonoLabel sx={{ display: { xs: "none", md: "block" } }}>
            {category.specifications.length} specs
          </MonoLabel>
          <Box sx={{ display: "flex" }}>
            <Tooltip title="Edit">
              <IconButton onClick={() => onEdit(category)}>
                <EditOutlinedIcon />
              </IconButton>
            </Tooltip>
            <Tooltip title="Delete">
              <IconButton onClick={() => onDelete(category)}>
                <DeleteOutlineOutlinedIcon />
              </IconButton>
            </Tooltip>
          </Box>
        </Box>
      ))}
    </Box>
  );
}
