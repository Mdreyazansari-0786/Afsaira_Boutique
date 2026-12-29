// Made by `npm run share` in the backend. Change it there: src/shared/palette.ts
/**
 * AFSAIRA's brand colours for places that CSS cannot reach: emails, the payment
 * window and the browser's own bar. The website itself uses src/styles/tokens.css,
 * and a test makes sure that both agree.
 */
export const palette = {
  wine: "#45121f",
  ivory: "#f7f3eb",
  gold: "#b99a64",
  champagne: "#d6bd91",
  rose: "#e6c8c3",
  blush: "#f3e1dc",
  espresso: "#211916",
  white: "#ffffff",
} as const;
