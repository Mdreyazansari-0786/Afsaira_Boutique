/** Only our own pages, so a link cannot send someone to another website after signing in. */
export const safeNext = (value: unknown) =>
  typeof value === "string" && /^\/(account|custom-stitching|admin|checkout|bag|shop|product|wishlist)(\/[\w-]+)*$/.test(value) ? value : "/account";
