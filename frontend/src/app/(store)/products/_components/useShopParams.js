"use client";

import { useCallback, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

// The shop keeps every choice in the URL:
//   /products?section=pc-parts&category=processors&brand=AMD&specs.Socket=AM5&sort=price_asc&page=2
// so the back button, refresh and shared links all show the same products.
//
// params     -> the current values as a plain object ({ section: "pc-parts", ... })
// update(changes) -> sets / removes values (null or "" removes) and goes to page 1,
//                    unless the change is the page itself
// filterKeys -> the keys that are filters (brand, price, stock, specs), used to clear them
export function useShopParams() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const params = useMemo(() => Object.fromEntries(searchParams.entries()), [searchParams]);

  const update = useCallback(
    (changes) => {
      const next = new URLSearchParams(searchParams);
      for (const [key, value] of Object.entries(changes)) {
        if (value === null || value === undefined || value === "") next.delete(key);
        else next.set(key, String(value));
      }
      if (!("page" in changes)) next.delete("page");

      const query = next.toString();
      router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [router, pathname, searchParams],
  );

  const filterKeys = Object.keys(params).filter(isFilterKey);

  return { params, update, filterKeys };
}

// brand, minPrice, maxPrice, inStock and every specs.* key
export const isFilterKey = (key) =>
  ["brand", "minPrice", "maxPrice", "inStock"].includes(key) || key.startsWith("specs.");

// { brand: null, "specs.Socket": null, ... } -> removes all of them in one update
export const clearKeys = (keys) => Object.fromEntries(keys.map((key) => [key, null]));

// "AMD,Intel" <-> ["AMD", "Intel"]: list filters are stored comma-separated
export const readList = (value) => (value ? value.split(",") : []);
export const toggleInList = (value, item) => {
  const list = readList(value);
  const next = list.includes(item) ? list.filter((v) => v !== item) : [...list, item];
  return next.join(",");
};
