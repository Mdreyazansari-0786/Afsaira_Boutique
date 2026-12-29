import { NextResponse, type NextRequest } from "next/server";
import { API } from "@/lib/api/address";

/** The AFSAIRA server, unless it answers under the website's own address. */
const server = API.startsWith("http") && new URL(API).origin;

/**
 * Tells browsers which other websites our pages may talk to, so that a script
 * slipped into a page cannot send anything elsewhere.
 */
export function proxy(request: NextRequest) {
  const dev = process.env.NODE_ENV === "development";
  // Staff upload the homepage film straight to Cloudinary. The rules of the first admin page they open count for all of them.
  const film = request.nextUrl.pathname.startsWith("/admin");
  // Only for the demo and the tests, where stand-ins for the paid services run on this computer
  const local = process.env.DEMO === "true" && "http://localhost:* http://127.0.0.1:*";
  const rules = {
    "default-src": ["'self'"],
    // Next.js puts small scripts into its pages, and pages kept in a cache cannot carry a fresh code for each
    "script-src": ["'self'", "'unsafe-inline'", dev && "'unsafe-eval'", local, "https://*.razorpay.com"],
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", server, "data:", "blob:", "https://res.cloudinary.com", local, "https://*.razorpay.com", "https://*.rzp.io"],
    // A film that the owner has uploaded plays from Cloudinary
    "media-src": ["'self'", "blob:", "https://res.cloudinary.com", local],
    "font-src": ["'self'", "data:"],
    "connect-src": ["'self'", dev && "ws:", server, film && "https://api.cloudinary.com", local, "https://*.razorpay.com"],
    "worker-src": ["'self'", "blob:"],
    "frame-src": ["https://*.razorpay.com", local],
    "form-action": ["'self'", "https://*.razorpay.com"],
    "frame-ancestors": ["'none'"],
    "base-uri": ["'none'"],
    "object-src": ["'none'"],
  };
  const policy = Object.entries(rules).map(([name, values]) => `${name} ${values.filter(Boolean).join(" ")}`).join("; ");
  const response = NextResponse.next();
  response.headers.set("Content-Security-Policy", policy);
  return response;
}

/** Pages only: files and answers from our own API do not run scripts. */
export const config = { matcher: ["/((?!api/|_next/|.*\\.[a-z0-9]+$).*)"] };
