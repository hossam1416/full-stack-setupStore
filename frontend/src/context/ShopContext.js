"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { cartService } from "@/services/cartService";
import { favoriteService } from "@/services/favoriteService";
import { useAuth } from "@/context/AuthContext";

// The logged-in user's cart and favorites, shared by the whole store:
// the header badges update the moment a product is added anywhere.
// Provided by (store)/layout.js, so it only exists for logged-in users.
const ShopContext = createContext(null);

const countItems = (cart) => cart.items.reduce((sum, item) => sum + item.quantity, 0);

export function ShopProvider({ children }) {
  const { user, updateUser } = useAuth();
  const [cartCount, setCartCount] = useState(0);
  // The logged-in user already comes with their favorites (from login or /users/me),
  // so they are known from the first render: no request, no empty flash on /favorites
  const [favoriteIds, setFavoriteIds] = useState(() => user?.favorites ?? []);

  // Load the cart count once when the store opens
  useEffect(() => {
    cartService
      .get()
      .then((cart) => setCartCount(countItems(cart)))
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

  // "Clear cart": one request empties it
  const clearCart = useCallback(async () => {
    setCartCount(countItems(await cartService.clear()));
  }, []);

  // After placing an order the server empties the cart: this resets the badge.
  const clearCartCount = useCallback(() => setCartCount(0), []);

  // Adds or removes; the API answers with the updated list of ids. The user object keeps
  // the same list, so the store opens with the right favorites after a visit to /admin.
  const toggleFavorite = useCallback(
    async (productId) => {
      const isFavorite = favoriteIds.includes(productId);
      const ids = await (isFavorite
        ? favoriteService.remove(productId)
        : favoriteService.add(productId));
      setFavoriteIds(ids);
      updateUser((current) => ({ ...current, favorites: ids }));
    },
    [favoriteIds, updateUser],
  );

  const value = {
    cartCount,
    addToCart,
    setCartQuantity,
    removeFromCart,
    clearCart,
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
