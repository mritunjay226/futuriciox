"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

interface ToastItem {
  id: number;
  tone: "success" | "error" | "info";
  message: string;
}

interface RevalidationContextValue {
  pendingEdits: number;
  isRevalidating: boolean;
  lastRevalidatedAt: number | null;
  markCatalogChanged: (message?: string) => void;
  notify: (message: string, tone?: "success" | "error" | "info") => void;
  revalidateStorefront: (options?: { silent?: boolean }) => Promise<boolean>;
}

const RevalidationContext = createContext<RevalidationContextValue | null>(null);

export function RevalidationProvider({ children }: { children: ReactNode }) {
  const [pendingEdits, setPendingEdits] = useState(0);
  const [isRevalidating, setIsRevalidating] = useState(false);
  const [lastRevalidatedAt, setLastRevalidatedAt] = useState<number | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const notify = useCallback(
    (message: string, tone: "success" | "error" | "info" = "info") => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      setToasts((prev) => [...prev.slice(-3), { id, tone, message }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const markCatalogChanged = useCallback(
    (message?: string) => {
      setPendingEdits((n) => n + 1);
      if (message) notify(message, "success");
    },
    [notify]
  );

  const revalidateStorefront = useCallback(
    async (options?: { silent?: boolean }) => {
      setIsRevalidating(true);
      try {
        const res = await fetch("/api/revalidate-storefront", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ tags: ["catalog"] }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          error?: string;
          revalidatedAt?: number;
        };
        if (!res.ok || !data.ok) {
          if (!options?.silent) {
            notify(data.error || "Storefront revalidation failed.", "error");
          }
          return false;
        }
        setPendingEdits(0);
        setLastRevalidatedAt(data.revalidatedAt ?? Date.now());
        if (!options?.silent) {
          notify("Storefront cache revalidated (tag: catalog).", "success");
        }
        return true;
      } catch (err) {
        if (!options?.silent) {
          notify(
            err instanceof Error ? err.message : "Failed to reach storefront.",
            "error"
          );
        }
        return false;
      } finally {
        setIsRevalidating(false);
      }
    },
    [notify]
  );

  const value = useMemo(
    () => ({
      pendingEdits,
      isRevalidating,
      lastRevalidatedAt,
      markCatalogChanged,
      notify,
      revalidateStorefront,
    }),
    [
      pendingEdits,
      isRevalidating,
      lastRevalidatedAt,
      markCatalogChanged,
      notify,
      revalidateStorefront,
    ]
  );

  return (
    <RevalidationContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className={`pointer-events-auto rounded-xl border px-4 py-3 text-sm font-medium shadow-lg transition ${
              t.tone === "error"
                ? "border-red-300 bg-red-50 text-red-900"
                : t.tone === "success"
                  ? "border-emerald-300 bg-emerald-50 text-emerald-950"
                  : "border-zinc-200 bg-white text-zinc-900"
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </RevalidationContext.Provider>
  );
}

export function useRevalidation() {
  const ctx = useContext(RevalidationContext);
  if (!ctx) {
    throw new Error("useRevalidation must be used within RevalidationProvider");
  }
  return ctx;
}
