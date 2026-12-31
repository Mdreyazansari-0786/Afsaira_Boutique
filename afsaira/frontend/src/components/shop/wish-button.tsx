"use client";

import { HeartIcon } from "@/components/ui/icons";
import { toggleWish, useWishes } from "./bag-store";

/** `words` says it in full, for the page of one piece. On a card there is only the heart. */
export function WishButton({ id, name, words, className = "" }: { id: string; name: string; words?: boolean; className?: string }) {
  const kept = useWishes().includes(id);
  return words ? (
    <button type="button" aria-pressed={kept} onClick={() => toggleWish(id, name)} className={`wish wish-words ${className}`}>
      <HeartIcon /><span className="stitch-link">{kept ? "In your wishlist" : "Add to wishlist"}</span>
    </button>
  ) : (
    <button type="button" aria-pressed={kept} aria-label={`Keep ${name} in the wishlist`} onClick={() => toggleWish(id, name)} className={`icon-btn wish ${className}`}>
      <HeartIcon />
    </button>
  );
}
