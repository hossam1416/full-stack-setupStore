"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Alert,
  Box,
  Button,
  Container,
  FormControlLabel,
  Skeleton,
  Stack,
  Switch,
  Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import { useApi } from "@/hooks/useApi";
import { compareService } from "@/services/compareService";
import { MAX_COMPARE, useCompare } from "@/context/CompareContext";
import MonoLabel from "@/components/MonoLabel";
import FadeIn from "@/components/FadeIn";
import CompareTable from "./_components/CompareTable";
import AddProductDialog from "./_components/AddProductDialog";

// /compare?ids=a,b,c  -> those products side by side (the link can be shared).
// /compare with no ids -> takes the products from the compare tray, if any.
// useSearchParams needs a Suspense boundary in Next.js.
export default function ComparePage() {
  return (
    <Container maxWidth="lg" sx={{ py: { xs: 4, md: 6 } }}>
      <Suspense fallback={null}>
        <Compare />
      </Suspense>
    </Container>
  );
}

function Compare() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const compare = useCompare();
  const [differencesOnly, setDifferencesOnly] = useState(false);
  const [adding, setAdding] = useState(false);

  const ids = [...new Set((searchParams.get("ids") ?? "").split(",").filter(Boolean))].slice(
    0,
    MAX_COMPARE,
  );
  const setIds = (list) =>
    router.replace(list.length ? `/compare?ids=${list.join(",")}` : "/compare", { scroll: false });

  // Opened from the header link: use what's in the tray
  const trayIds = compare.items.map((item) => item._id).join(",");
  useEffect(() => {
    if (ids.length === 0 && trayIds) router.replace(`/compare?ids=${trayIds}`);
  }, [ids.length, trayIds, router]);

  const {
    data: products,
    loading,
    error,
  } = useApi(() => (ids.length ? compareService.get(ids) : Promise.resolve([])), [ids.join(",")]);

  // Changes on this page also update the tray, so both stay the same
  function remove(id) {
    setIds(ids.filter((x) => x !== id));
    compare.remove(id);
  }
  function add(product) {
    setIds([...ids, product._id]);
    compare.add(product);
    setAdding(false);
  }

  // The products' category; none while the comparison is empty (the dialog then asks for one)
  const category = ids.length ? (products?.[0]?.category ?? null) : null;

  const dialog = (
    <AddProductDialog
      open={adding}
      onClose={() => setAdding(false)}
      category={category}
      excludeIds={ids}
      onPick={add}
    />
  );

  if (ids.length === 0) {
    return (
      <>
        <EmptyState onChoose={() => setAdding(true)} />
        {dialog}
      </>
    );
  }

  if (error) {
    return (
      <Alert
        severity="error"
        action={
          <Button color="inherit" size="small" onClick={() => setIds([])}>
            Start over
          </Button>
        }
      >
        {error.message}
      </Alert>
    );
  }

  const mixed = products?.some((p) => p.category?._id !== category?._id);

  return (
    <>
      <Box
        sx={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "flex-end",
          justifyContent: "space-between",
          gap: 2,
          mb: 3,
        }}
      >
        <Box>
          <MonoLabel color="primary.main">/ Compare</MonoLabel>
          <Typography variant="h2" sx={{ fontSize: { xs: 30, md: 40 }, mt: 0.5 }}>
            {category ? `Comparing ${category.name}` : "Compare"}
          </Typography>
        </Box>
        <FormControlLabel
          control={
            <Switch
              checked={differencesOnly}
              onChange={(e) => setDifferencesOnly(e.target.checked)}
            />
          }
          label="Show differences only"
        />
      </Box>

      {mixed && (
        <Alert severity="warning" sx={{ mb: 3 }}>
          These products are from different categories, so only the specs of {category.name} are
          compared.
        </Alert>
      )}

      {!products ? (
        <Skeleton variant="rounded" height={480} />
      ) : (
        <FadeIn>
          <Box
            sx={{
              border: 1,
              borderColor: "divider",
              borderRadius: 1,
              opacity: loading ? 0.6 : 1,
              transition: "opacity 0.2s",
            }}
          >
            <CompareTable
              products={products}
              differencesOnly={differencesOnly}
              onRemove={remove}
              onAdd={() => setAdding(true)}
            />
          </Box>
        </FadeIn>
      )}

      {dialog}
    </>
  );
}

function EmptyState({ onChoose }) {
  return (
    <Box sx={{ py: 10, textAlign: "center", maxWidth: 520, mx: "auto" }}>
      <MonoLabel color="primary.main">/ Compare</MonoLabel>
      <Typography variant="h3" sx={{ mt: 1, mb: 2 }}>
        Nothing to compare yet
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 4 }}>
        Choose products here, or press ⇄ on any product in the shop. You can compare up to{" "}
        {MAX_COMPARE} products from the same category.
      </Typography>
      <Stack direction="row" spacing={1.5} justifyContent="center">
        <Button variant="contained" startIcon={<AddIcon />} onClick={onChoose}>
          Choose products
        </Button>
        <Button component={Link} href="/products" variant="outlined">
          Go to the shop
        </Button>
      </Stack>
    </Box>
  );
}
