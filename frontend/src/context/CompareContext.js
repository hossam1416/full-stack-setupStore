"use client";

import { createContext, useContext, useEffect, useState } from "react";
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Typography,
} from "@mui/material";

// The products picked for comparison (up to 4, all from the same category).
// Shown by the compare tray at the bottom of the store and used by the compare page.
// Saved in the browser, so a refresh doesn't lose them.
// Provided by (store)/layout.js, which only renders in the browser after login,
// so reading localStorage on the first render is safe.
const CompareContext = createContext(null);

export const MAX_COMPARE = 4;
const STORAGE_KEY = "compare";

// Only what the tray needs; the compare page loads the full products itself.
const toItem = (product) => ({
  _id: product._id,
  name: product.name,
  category: { _id: product.category?._id, name: product.category?.name },
});

function readSaved() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? [];
  } catch {
    return [];
  }
}

export function CompareProvider({ children }) {
  const [items, setItems] = useState(readSaved);
  // A product from another category waiting for "Start a new comparison?"
  const [pending, setPending] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // storage blocked (private mode...): the list just isn't remembered
    }
  }, [items]);

  const has = (id) => items.some((item) => item._id === id);
  const remove = (id) => setItems((list) => list.filter((item) => item._id !== id));
  const clear = () => setItems([]);

  // Adds the product, unless the list is full. A different category asks first.
  function add(product) {
    if (has(product._id) || items.length >= MAX_COMPARE) return;
    if (items.length > 0 && items[0].category._id !== product.category?._id) {
      setPending(product);
      return;
    }
    setItems((list) => [...list, toItem(product)]);
  }

  const toggle = (product) => (has(product._id) ? remove(product._id) : add(product));

  function startOver() {
    setItems([toItem(pending)]);
    setPending(null);
  }

  return (
    <CompareContext.Provider
      value={{ items, has, add, remove, toggle, clear, isFull: items.length >= MAX_COMPARE }}
    >
      {children}

      <Dialog open={Boolean(pending)} onClose={() => setPending(null)} maxWidth="xs">
        <DialogTitle>Start a new comparison?</DialogTitle>
        <DialogContent>
          <Typography color="text.secondary">
            You&apos;re comparing {items[0]?.category.name}. {pending?.category?.name} can only be
            compared with other {pending?.category?.name}.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPending(null)}>Keep current</Button>
          <Button variant="contained" onClick={startOver}>
            Start new
          </Button>
        </DialogActions>
      </Dialog>
    </CompareContext.Provider>
  );
}

export function useCompare() {
  return useContext(CompareContext);
}
