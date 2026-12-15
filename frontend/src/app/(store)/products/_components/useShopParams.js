"use client";

import { useCallback, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

// filters are saved in the URL, so refresh and shared links work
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

const isFilterKey = (key) =>
  ["brand", "minPrice", "maxPrice", "inStock"].includes(key) || key.startsWith("specs.");

export const clearKeys = (keys) => Object.fromEntries(keys.map((key) => [key, null]));

export const readList = (value) => (value ? value.split(",") : []);
export const toggleInList = (value, item) => {
  const list = readList(value);
  const next = list.includes(item) ? list.filter((v) => v !== item) : [...list, item];
  return next.join(",");
};
