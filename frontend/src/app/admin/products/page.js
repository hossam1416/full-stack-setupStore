"use client";

import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  IconButton,
  MenuItem,
  Pagination,
  Skeleton,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import SearchIcon from "@mui/icons-material/Search";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined";
import { useApi } from "@/hooks/useApi";
import { productService } from "@/services/productService";
import { categoryService } from "@/services/categoryService";
import MonoLabel from "@/components/MonoLabel";
import { formatPrice } from "@/utils/format";
import { FONTS } from "@/theme/theme";
import { HAIRLINE } from "@/theme/patterns";
import ConfirmDialog from "../_components/ConfirmDialog";
import ProductForm from "./_components/ProductForm";

const PER_PAGE = 20;

// /admin/products: search, filter by category, add / edit / delete.
export default function AdminProductsPage() {
  const [search, setSearch] = useState(""); // what's typed
  const [query, setQuery] = useState({ search: "", category: "", page: 1 }); // what's loaded
  const [version, setVersion] = useState(0); // bump to load the list again
  const reload = () => setVersion((v) => v + 1);

  const { data: categories } = useApi(() => categoryService.list());
  const { data, loading, error } = useApi(
    () =>
      productService.list({
        search: query.search || undefined,
        category: query.category || undefined,
        page: query.page,
        limit: PER_PAGE,
      }),
    [query, version],
  );

  // editing: null = closed, "new" = add form, a product = edit form
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  function submitSearch(e) {
    e.preventDefault();
    setQuery({ ...query, search: search.trim(), page: 1 });
  }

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
          <MonoLabel color="primary.main">/ Products</MonoLabel>
          <Typography variant="h2" sx={{ fontSize: { xs: 28, md: 36 }, mt: 0.5 }}>
            Products
          </Typography>
          {data && <MonoLabel>{data.total} products</MonoLabel>}
        </Box>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => setEditing("new")}
          disabled={!categories?.length}
        >
          Add product
        </Button>
      </Box>

      <Box
        component="form"
        onSubmit={submitSearch}
        sx={{ display: "grid", gridTemplateColumns: { sm: "1fr 240px" }, gap: 2 }}
      >
        <TextField
          size="small"
          placeholder="Search by name or brand, then press Enter"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          slotProps={{
            input: {
              endAdornment: (
                // Enter needs this button too: the category menu holds a hidden input, and
                // browsers don't submit a form with two inputs and no submit button
                <IconButton type="submit" size="small" edge="end" aria-label="Search products">
                  <SearchIcon fontSize="small" />
                </IconButton>
              ),
            },
          }}
        />
        <TextField
          select
          size="small"
          value={query.category}
          onChange={(e) => setQuery({ ...query, category: e.target.value, page: 1 })}
          slotProps={{ select: { displayEmpty: true } }}
        >
          <MenuItem value="">All categories</MenuItem>
          {(categories ?? []).map((c) => (
            <MenuItem key={c._id} value={c._id}>
              {c.name}
            </MenuItem>
          ))}
        </TextField>
      </Box>

      {error ? (
        <Alert severity="error">{error.message}</Alert>
      ) : !data ? (
        <Skeleton variant="rounded" height={400} />
      ) : data.products.length === 0 ? (
        <Typography color="text.secondary">No products found.</Typography>
      ) : (
        <Box
          sx={{
            border: 1,
            borderColor: "divider",
            borderRadius: 1,
            bgcolor: "background.paper",
            opacity: loading ? 0.5 : 1, // fade the old list while the next one loads
            transition: "opacity 0.2s",
          }}
        >
          {data.products.map((product) => (
            <ProductRow
              key={product._id}
              product={product}
              onEdit={() => setEditing(product)}
              onDelete={() => setDeleting(product)}
            />
          ))}
        </Box>
      )}

      {data?.totalPages > 1 && (
        <Pagination
          count={data.totalPages}
          page={query.page}
          onChange={(_, page) => setQuery({ ...query, page })}
          shape="rounded"
          sx={{ justifySelf: "center" }}
        />
      )}

      {editing && (
        <ProductForm
          product={editing === "new" ? null : editing}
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
        text="It is also removed from every cart, favorites list and saved build. Past orders keep its name and price."
        onConfirm={async () => {
          await productService.remove(deleting._id);
          reload();
        }}
        onClose={() => setDeleting(null)}
      />
    </Box>
  );
}

// Name + brand, category, price, stock, edit / delete.
function ProductRow({ product, onEdit, onDelete }) {
  const stockColor =
    product.stock === 0 ? "error.main" : product.stock < 10 ? "warning.main" : "text.secondary";

  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: { xs: "1fr auto", md: "1fr 160px 120px 90px auto" },
        alignItems: "center",
        gap: 2,
        px: 2,
        py: 1.5,
        "& + &": { borderTop: HAIRLINE },
      }}
    >
      <Box sx={{ minWidth: 0 }}>
        <Typography fontWeight={600} noWrap>
          {product.name}
        </Typography>
        <MonoLabel>{product.brand || "No brand"}</MonoLabel>
      </Box>
      <Typography
        variant="body2"
        color="text.secondary"
        noWrap
        sx={{ display: { xs: "none", md: "block" } }}
      >
        {product.category?.name}
      </Typography>
      <Typography
        sx={{ fontFamily: FONTS.mono, textAlign: "right", display: { xs: "none", md: "block" } }}
      >
        {formatPrice(product.price)}
      </Typography>
      <MonoLabel
        color={stockColor}
        sx={{ textAlign: "right", display: { xs: "none", md: "block" } }}
      >
        {product.stock} in stock
      </MonoLabel>
      <Box sx={{ display: "flex" }}>
        <Tooltip title="Edit">
          <IconButton onClick={onEdit}>
            <EditOutlinedIcon />
          </IconButton>
        </Tooltip>
        <Tooltip title="Delete">
          <IconButton onClick={onDelete}>
            <DeleteOutlineOutlinedIcon />
          </IconButton>
        </Tooltip>
      </Box>
    </Box>
  );
}
