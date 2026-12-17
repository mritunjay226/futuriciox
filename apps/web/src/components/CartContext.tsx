"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import type { CartItem, Product } from "@/lib/types";
import type { HydratedCartLine } from "@/lib/format";

const CART_STORAGE_KEY = "fiox_cart_v2";
const FAV_STORAGE_KEY = "fiox_favorites_v1";
const EMPTY_ITEMS: CartItem[] = [];
const EMPTY_FAVS: string[] = [];

interface CartContextValue {
  items: CartItem[];
  hydratedLines: HydratedCartLine[];
  totalItems: number;
  uniqueCount: number;
  subtotal: number;
  favorites: string[];
  isDrawerOpen: boolean;
  toastMessage: string | null;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (sku: string, qty?: number, openOnAdd?: boolean) => void;
  setItemQty: (sku: string, qty: number) => void;
  removeItem: (sku: string) => void;
  clearCart: () => void;
  importItems: (incoming: CartItem[], replace?: boolean) => void;
  getItemQty: (sku: string) => number;
  toggleFavorite: (sku: string) => void;
  isFavorite: (sku: string) => boolean;
  showToast: (msg: string) => void;
}

const CartContext = createContext<CartContextValue | null>(null);

let cachedRaw: string | null = null;
let cachedParsed: CartItem[] = EMPTY_ITEMS;
let cachedFavRaw: string | null = null;
let cachedFavParsed: string[] = EMPTY_FAVS;
let isClientHydrated = false;
const listeners = new Set<() => void>();

function readStorageSnapshot(): CartItem[] {
  if (typeof window === "undefined") return EMPTY_ITEMS;
  try {
    let raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) {
      const legacySel = window.localStorage.getItem("fiox_v20_selected");
      const legacyQty = window.localStorage.getItem("fiox_v20_quantities");
      if (legacySel) {
        const keys = JSON.parse(legacySel) as string[];
        const qtyMap = new Map<string, number>(legacyQty ? JSON.parse(legacyQty) : []);
        const migrated = keys
          .map((k) => ({
            sku: String(k).trim().toUpperCase(),
            qty: Math.max(1, Number(qtyMap.get(k)) || 1),
          }))
          .filter((i) => i.sku.length > 0);
        raw = JSON.stringify(migrated);
        window.localStorage.setItem(CART_STORAGE_KEY, raw);
      }
    }
    if (!raw) {
      cachedRaw = null;
      cachedParsed = EMPTY_ITEMS;
      return EMPTY_ITEMS;
    }
    if (raw === cachedRaw) return cachedParsed;
    const parsed = JSON.parse(raw) as CartItem[];
    if (Array.isArray(parsed)) {
      cachedRaw = raw;
      cachedParsed = parsed
        .filter((i) => i && typeof i.sku === "string" && i.sku.trim().length > 0)
        .map((i) => ({
          sku: i.sku.trim().toUpperCase(),
          qty: Math.max(1, Math.min(999, Math.round(Number(i.qty) || 1))),
        }));
      return cachedParsed;
    }
  } catch {
    // ignore storage errors
  }
  return EMPTY_ITEMS;
}

function readFavoritesSnapshot(): string[] {
  if (typeof window === "undefined") return EMPTY_FAVS;
  try {
    const raw = window.localStorage.getItem(FAV_STORAGE_KEY);
    if (!raw) {
      cachedFavRaw = null;
      cachedFavParsed = EMPTY_FAVS;
      return EMPTY_FAVS;
    }
    if (raw === cachedFavRaw) return cachedFavParsed;
    const parsed = JSON.parse(raw) as string[];
    if (Array.isArray(parsed)) {
      cachedFavRaw = raw;
      cachedFavParsed = parsed
        .map((s) => String(s).trim().toUpperCase())
        .filter((s) => s.length > 0);
      return cachedFavParsed;
    }
  } catch {
    // ignore
  }
  return EMPTY_FAVS;
}

function writeStorage(next: CartItem[]) {
  if (typeof window === "undefined") return;
  try {
    const raw = JSON.stringify(next);
    cachedRaw = raw;
    cachedParsed = next;
    window.localStorage.setItem(CART_STORAGE_KEY, raw);
    listeners.forEach((cb) => cb());
  } catch {
    // ignore
  }
}

function writeFavorites(next: string[]) {
  if (typeof window === "undefined") return;
  try {
    const raw = JSON.stringify(next);
    cachedFavRaw = raw;
    cachedFavParsed = next;
    window.localStorage.setItem(FAV_STORAGE_KEY, raw);
    listeners.forEach((cb) => cb());
  } catch {
    // ignore
  }
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  const onStorage = (e: StorageEvent) => {
    if (e.key === CART_STORAGE_KEY || e.key === FAV_STORAGE_KEY) callback();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

function readHydratedCartSnapshot(): CartItem[] {
  return isClientHydrated ? readStorageSnapshot() : EMPTY_ITEMS;
}

function readHydratedFavoritesSnapshot(): string[] {
  return isClientHydrated ? readFavoritesSnapshot() : EMPTY_FAVS;
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const items = useSyncExternalStore(
    subscribe,
    readHydratedCartSnapshot,
    () => EMPTY_ITEMS
  );
  const favorites = useSyncExternalStore(
    subscribe,
    readHydratedFavoritesSnapshot,
    () => EMPTY_FAVS
  );

  useEffect(() => {
    if (!isClientHydrated) {
      isClientHydrated = true;
      listeners.forEach((cb) => cb());
    }
  }, []);

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const itemSkus = useMemo(
    () => Array.from(new Set(items.map((i) => i.sku.toUpperCase()))).sort(),
    [items]
  );

  const queriedProducts = useQuery(
    api.catalog.getBySkus,
    itemSkus.length > 0 ? { skus: itemSkus } : "skip"
  );

  const productBySku = useMemo(() => {
    const map = new Map<string, Product>();
    for (const p of queriedProducts ?? []) {
      map.set(p.sku.toUpperCase(), p);
    }
    return map;
  }, [queriedProducts]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 2600);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  const openDrawer = useCallback(() => setIsDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);

  const addItem = useCallback(
    (sku: string, qty = 1, openOnAdd = false) => {
      const normSku = sku.trim().toUpperCase();
      if (!normSku) return;
      const prod = productBySku.get(normSku);
      const safeQty = Math.max(1, Math.min(999, Math.round(qty)));
      const prev = readStorageSnapshot();
      const idx = prev.findIndex((i) => i.sku === normSku);
      let next: CartItem[];
      if (idx >= 0) {
        next = [...prev];
        next[idx] = { ...next[idx], qty: Math.min(999, next[idx].qty + safeQty) };
      } else {
        next = [{ sku: normSku, qty: safeQty }, ...prev];
      }
      writeStorage(next);
      const label = prod
        ? `${prod.name.slice(0, 40)}${prod.name.length > 40 ? "…" : ""}`
        : normSku;
      showToast(`Added ${label} to cart`);
      if (openOnAdd) setIsDrawerOpen(true);
    },
    [productBySku, showToast]
  );

  const setItemQty = useCallback((sku: string, qty: number) => {
    const normSku = sku.toUpperCase();
    const safeQty = Math.round(qty);
    const prev = readStorageSnapshot();
    const next =
      safeQty <= 0
        ? prev.filter((i) => i.sku !== normSku)
        : prev.map((i) =>
            i.sku === normSku ? { ...i, qty: Math.min(999, safeQty) } : i
          );
    writeStorage(next);
  }, []);

  const removeItem = useCallback((sku: string) => {
    const normSku = sku.toUpperCase();
    writeStorage(readStorageSnapshot().filter((i) => i.sku !== normSku));
  }, []);

  const clearCart = useCallback(() => {
    writeStorage([]);
  }, []);

  const importItems = useCallback(
    (incoming: CartItem[], replace = true) => {
      const valid = incoming
        .map((i) => ({
          sku: i.sku.trim().toUpperCase(),
          qty: Math.max(1, Math.min(999, Math.round(i.qty))),
        }))
        .filter((i) => i.sku.length > 0);
      if (!valid.length) return;
      const prev = readStorageSnapshot();
      if (replace) {
        writeStorage(valid);
      } else {
        const map = new Map(prev.map((i) => [i.sku, i.qty]));
        for (const item of valid) {
          map.set(item.sku, (map.get(item.sku) || 0) + item.qty);
        }
        writeStorage(Array.from(map.entries()).map(([sku, qty]) => ({ sku, qty })));
      }
      showToast(`Loaded ${valid.length} item(s) from shared cart link`);
    },
    [showToast]
  );

  const getItemQty = useCallback(
    (sku: string) => {
      const normSku = sku.toUpperCase();
      return items.find((i) => i.sku === normSku)?.qty || 0;
    },
    [items]
  );

  const toggleFavorite = useCallback(
    (sku: string) => {
      const normSku = sku.toUpperCase();
      const prev = readFavoritesSnapshot();
      const exists = prev.includes(normSku);
      const next = exists ? prev.filter((s) => s !== normSku) : [normSku, ...prev];
      writeFavorites(next);
      showToast(exists ? `Removed ${normSku} from Favorites` : `Saved ${normSku} to Favorites`);
    },
    [showToast]
  );

  const isFavorite = useCallback(
    (sku: string) => favorites.includes(sku.toUpperCase()),
    [favorites]
  );

  const hydratedLines = useMemo<HydratedCartLine[]>(() => {
    return items
      .map((item) => {
        const product = productBySku.get(item.sku);
        if (!product) return null;
        return {
          product,
          qty: item.qty,
          lineTotal: product.price * item.qty,
        };
      })
      .filter((line): line is HydratedCartLine => line !== null);
  }, [items, productBySku]);

  const totalItems = useMemo(
    () =>
      hydratedLines.length > 0
        ? hydratedLines.reduce((sum, l) => sum + l.qty, 0)
        : items.reduce((sum, i) => sum + i.qty, 0),
    [hydratedLines, items]
  );

  const subtotal = useMemo(
    () => hydratedLines.reduce((sum, l) => sum + l.lineTotal, 0),
    [hydratedLines]
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      hydratedLines,
      totalItems,
      uniqueCount: hydratedLines.length,
      subtotal,
      favorites,
      isDrawerOpen,
      toastMessage,
      openDrawer,
      closeDrawer,
      addItem,
      setItemQty,
      removeItem,
      clearCart,
      importItems,
      getItemQty,
      toggleFavorite,
      isFavorite,
      showToast,
    }),
    [
      items,
      hydratedLines,
      totalItems,
      subtotal,
      favorites,
      isDrawerOpen,
      toastMessage,
      openDrawer,
      closeDrawer,
      addItem,
      setItemQty,
      removeItem,
      clearCart,
      importItems,
      getItemQty,
      toggleFavorite,
      isFavorite,
      showToast,
    ]
  );

  return (
    <CartContext.Provider value={value}>
      {children}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-full border px-4 py-2.5 text-xs font-medium text-white shadow-2xl"
          style={{
            background: "var(--bg-surface)",
            borderColor: "var(--accent-border)",
          }}
        >
          <span
            className="h-2 w-2 rounded-full"
            style={{ background: "var(--accent)" }}
            aria-hidden="true"
          />
          <span>{toastMessage}</span>
        </div>
      )}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
