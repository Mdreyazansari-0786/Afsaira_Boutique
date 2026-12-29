import localFont from "next/font/local";

export const cormorant = localFont({
  src: [
    { path: "../assets/fonts/cormorant-garamond.woff2", style: "normal", weight: "300 700" },
    { path: "../assets/fonts/cormorant-garamond-italic.woff2", style: "italic", weight: "300 700" },
  ],
  variable: "--font-cormorant",
  display: "swap",
  adjustFontFallback: "Times New Roman",
});

export const manrope = localFont({
  src: "../assets/fonts/manrope.woff2",
  variable: "--font-manrope",
  weight: "200 800",
  display: "swap",
});
