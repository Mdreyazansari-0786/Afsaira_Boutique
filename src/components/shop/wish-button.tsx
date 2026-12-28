"use client";

import { HeartIcon } from "@/components/ui/icons";
import { toggleWish, useWishes } from "./bag-store";

export function WishButton({ id, name, className = "" }: { id: string; name: string; className?: string }) {
  const kept = useWishes().includes(id);
  return (
    <button type="button" aria-pressed={kept} aria-label={`Keep ${name} in the wishlist`} onClick={() => toggleWish(id)} className={`icon-btn wish ${className}`}>
      <HeartIcon />
    </button>
  );
}
