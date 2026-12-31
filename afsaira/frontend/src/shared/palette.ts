// Made by `npm run share` in the backend. Change it there: src/shared/palette.ts
/**
 * AFSAIRA's brand colours for places that CSS cannot reach: emails, the payment
 * window and the browser's own bar. The website itself uses src/styles/tokens.css,
 * and a test makes sure that both agree.
 */
export const palette = {
  wine: "#6b1238",
  petal: "#fadde3",
  ivory: "#fff7f5",
  gold: "#bf9560",
  champagne: "#ecc9a5",
  rose: "#f2b6c4",
  lilac: "#e8d8f0",
  plum: "#2c0d1d",
  white: "#ffffff",
} as const;
