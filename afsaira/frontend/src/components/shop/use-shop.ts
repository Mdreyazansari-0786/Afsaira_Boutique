"use client";

import { useCallback, useEffect, useState } from "react";
import { send } from "@/components/account/send";
import type { Terms } from "@/shared/shop/bag";
import type { Product } from "@/shared/shop/product";

export type Shop = { state: "loading" | "ready" | "closed" | "failed"; products: Map<string, Product>; terms: Terms | null; reload: () => void };

/** Asks the server what these pieces cost now and how many are left. */
export function useShop(ids: string[], wanted = true): Shop {
  const key = [...new Set(ids)].sort().join(" ");
  const [answer, setAnswer] = useState<{ key: string; state: Shop["state"]; products: Map<string, Product>; terms: Terms | null } | null>(null);
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    if (!wanted) return;
    let gone = false;
    void send("/cart/check", "POST", { products: key ? key.split(" ") : [] }).then(({ ok, code, data }) => {
      if (gone) return;
      const products = new Map(((data.products as Product[] | undefined) ?? []).map((product) => [product.id, product]));
      setAnswer({ key, state: ok ? "ready" : code === "closed" ? "closed" : "failed", products, terms: ok ? (data.terms as Terms) : null });
    });
    return () => {
      gone = true;
    };
  }, [key, wanted, turn]);
  const reload = useCallback(() => setTurn((n) => n + 1), []);
  // While one piece is added or removed, the earlier answer still stands for the others
  const current = answer && (answer.key === key || answer.products.size > 0) ? answer : null;
  return { state: current?.state ?? "loading", products: current?.products ?? new Map<string, Product>(), terms: current?.terms ?? null, reload };
}
