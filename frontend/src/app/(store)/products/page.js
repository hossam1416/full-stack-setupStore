"use client";

import { Suspense } from "react";
import { Box, Container } from "@mui/material";
import { useApi } from "@/hooks/useApi";
import { sectionService } from "@/services/sectionService";
import { productService } from "@/services/productService";
import SectionPicker from "./_components/SectionPicker";
import ShopHeader from "./_components/ShopHeader";
import FilterPanel, { MobileFilters } from "./_components/FilterPanel";
import ProductResults, { PAGE_SIZE } from "./_components/ProductResults";
import { useShopParams } from "./_components/useShopParams";

// useSearchParams needs Suspense in Next.js
export default function ProductsPage() {
  return (
    <Container maxWidth="lg" sx={{ py: { xs: 4, md: 6 } }}>
      <Suspense fallback={null}>
        <Shop />
      </Suspense>
    </Container>
  );
}

function Shop() {
  const { params } = useShopParams();
  const browsing = params.section || params.category || params.search || params.view === "all";
  return browsing ? <ProductBrowser /> : <SectionPicker />;
}

function ProductBrowser() {
  const { params, update, filterKeys } = useShopParams();

  // flatMap puts the categories of all sections in one list
  const { data: sections } = useApi(() => sectionService.listWithCategories());
  const category = sections?.flatMap((s) => s.categories).find((c) => c.slug === params.category);
  const section = sections?.find((s) =>
    category ? s.categories.includes(category) : s.slug === params.section,
  );

  const scope = params.category
    ? { category: params.category }
    : params.section
      ? { section: params.section }
      : null;
  const filters = useApi(
    () => (scope ? productService.filters(scope) : Promise.resolve(null)),
    [scope],
  );

  const query = { ...params, limit: PAGE_SIZE };
  const products = useApi(() => productService.list(query), [query]);

  const panelProps = { filters: filters.data, loading: filters.loading, params, update };

  return (
    <>
      <ShopHeader
        section={section}
        category={category}
        search={params.search}
        params={params}
        update={update}
        filterKeys={filterKeys}
      />

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { md: "250px 1fr" },
          gap: { md: 5 },
          alignItems: "start",
        }}
      >
        <Box
          component="aside"
          sx={{
            display: { xs: "none", md: "block" },
            position: "sticky",
            top: 88,
            maxHeight: "calc(100vh - 110px)",
            overflowY: "auto",
            pr: 1,
          }}
        >
          <FilterPanel {...panelProps} />
        </Box>

        <ProductResults
          result={products.data}
          loading={products.loading}
          params={params}
          update={update}
          filterKeys={filterKeys}
          toolbarStart={
            <Box sx={{ display: { md: "none" } }}>
              <MobileFilters activeCount={filterKeys.length} {...panelProps} />
            </Box>
          }
        />
      </Box>
    </>
  );
}
