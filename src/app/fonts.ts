import localFont from "next/font/local";

export const bodoni = localFont({
  src: "../assets/fonts/bodoni-moda.woff2",
  variable: "--font-bodoni",
  weight: "400 900",
  display: "swap",
});

export const instrument = localFont({
  src: "../assets/fonts/instrument-sans.woff2",
  variable: "--font-instrument",
  weight: "400 700",
  display: "swap",
});
