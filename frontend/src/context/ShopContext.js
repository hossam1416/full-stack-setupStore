"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { cartService } from "@/services/cartService";
import { favoriteService } from "@/services/favoriteService";
import { authService } from "@/services/authService";

// The logged-in user's cart and favorites, shared by the whole store:
// the header badges update the moment a product is added anywhere.
// Provided by (store)/layout.js, so it only exists for logged-in users.
const ShopContext = createContext(null);

const countItems = (cart) => cart.items.reduce((sum, item) => sum + item.quantity, 0);

export function ShopProvider({ children }) {
  const [cartCount, setCartCount] = useState(0);
  const [favoriteIds, setFavoriteIds] = useState([]);

  // Load once when the store opens
  useEffect(() => {
    cartService
      .get()
      .then((cart) => setCartCount(countItems(cart)))
      .catch(() => {});
    authService
      .getMe()
      .then((me) => setFavoriteIds(me.favorites ?? []))
      .catch(() => {});
  }, []);

  // Every cart call answers with the updated cart, so the count is always exact.
  const addToCart = useCallback(async (productId, quantity = 1) => {
    setCartCount(countItems(await cartService.add(productId, quantity)));
  }, []);

  const setCartQuantity = useCallback(async (productId, quantity) => {
    setCartCount(countItems(await cartService.setQuantity(productId, quantity)));
  }, []);

  const removeFromCart = useCallback(async (productId) => {
    setCartCount(countItems(await cartService.remove(productId)));
  }, []);

  // After placing an order the server empties the cart: this resets the badge.
  const clearCartCount = useCallback(() => setCartCount(0), []);

  // Adds or removes; the API answers with the updated list of ids.
  const toggleFavorite = useCallback(
    async (productId) => {
      const isFavorite = favoriteIds.includes(productId);
      setFavoriteIds(
        await (isFavorite ? favoriteService.remove(productId) : favoriteService.add(productId)),
      );
    },
    [favoriteIds],
  );

  const value = {
    cartCount,
    addToCart,
    setCartQuantity,
    removeFromCart,
    clearCartCount,
    favoriteIds,
    isFavorite: (productId) => favoriteIds.includes(productId),
    toggleFavorite,
  };

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

export function useShop() {
  return useContext(ShopContext);
}
