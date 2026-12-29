import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: 'camera=(), microphone=(), geolocation=(), payment=(self "https://api.razorpay.com" "https://checkout.razorpay.com")' },
  // Not "same-origin": Razorpay opens a bank's page in a window of its own
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
];

/** Your own address when it is set, otherwise the one Vercel gives the website. */
const { NEXT_PUBLIC_SITE_URL, VERCEL_PROJECT_PRODUCTION_URL } = process.env;
const address = NEXT_PUBLIC_SITE_URL || (VERCEL_PROJECT_PRODUCTION_URL ? `https://${VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

/**
 * Optional. When the AFSAIRA server has no address under your own domain, the website
 * can pass requests on: BACKEND_URL names the server and NEXT_PUBLIC_API_URL is "/api".
 */
const { BACKEND_URL } = process.env;

const nextConfig: NextConfig = {
  env: { NEXT_PUBLIC_SITE_URL: address.replace(/\/+$/, "") },
  poweredByHeader: false,
  // Next.js would write files with advice for programming assistants into this folder
  agentRules: false,
  experimental: { agentUpgrade: false },
  images: { formats: ["image/avif", "image/webp"] },
  async redirects() {
    return [
      { source: "/admin/catalogue", destination: "/admin/products", permanent: true },
      { source: "/admin/measurements", destination: "/admin/enquiries", permanent: false },
      { source: "/collections", destination: "/shop", permanent: true },
      { source: "/collections/women", destination: "/shop", permanent: true },
      { source: "/collections/girls", destination: "/shop/girls", permanent: true },
    ];
  },
  async rewrites() {
    return BACKEND_URL ? [{ source: "/api/:path*", destination: `${BACKEND_URL.replace(/\/+$/, "")}/:path*` }] : [];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Film files are never changed in place: a new film gets a new name
      { source: "/film/:file", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      // These two can be swapped under the same name, so browsers ask again after a day
      { source: "/:folder(videos|images)/:file", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }] },
    ];
  },
};

export default nextConfig;
