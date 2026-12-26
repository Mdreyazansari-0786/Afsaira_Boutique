import "server-only";
import type { CollectionReference, Query } from "firebase-admin/firestore";

const SIZE = 40;

/** One page of a long list, newest first. `after` is the id of the last row of the page before. */
export async function readPage(from: CollectionReference, query: Query, after: string | undefined, field = "createdAt") {
  let ordered = query.orderBy(field, "desc");
  if (after && /^[\w-]{1,64}$/.test(after)) {
    const last = await from.doc(after).get();
    if (last.exists) ordered = ordered.startAfter(last);
  }
  const found = await ordered.limit(SIZE + 1).get();
  const docs = found.docs.slice(0, SIZE);
  return { docs, more: found.size > SIZE ? (docs.at(-1)?.id ?? null) : null };
}
