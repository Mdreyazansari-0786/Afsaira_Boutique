import { NextResponse } from "next/server";
import { isDemo, paymentsMode } from "@/lib/server/settings";

/**
 * Tells browsers which other websites our pages may talk to, so that a script
 * slipped into a page cannot send anything elsewhere. Built on each visit,
 * because Razorpay is needed only while payments are open.
 */
export function proxy() {
  const dev = process.env.NODE_ENV === "development";
  const pay = paymentsMode() !== "off";
  // The sample data's stand-ins run on this computer
  const local = isDemo() && "http://localhost:* http://127.0.0.1:*";
  const rules = {
    "default-src": ["'self'"],
    // Next.js puts small scripts into its pages, and pages kept in a cache cannot carry a fresh code for each
    "script-src": ["'self'", "'unsafe-inline'", dev && "'unsafe-eval'", local, pay && "https://*.razorpay.com"],
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "data:", "blob:", "https://res.cloudinary.com", local, pay && "https://*.razorpay.com", pay && "https://*.rzp.io"],
    "font-src": ["'self'", "data:"],
    "connect-src": ["'self'", dev && "ws:", "https://identitytoolkit.googleapis.com", "https://securetoken.googleapis.com", local, pay && "https://*.razorpay.com"],
    "worker-src": ["'self'", "blob:"],
    "frame-src": pay ? ["https://*.razorpay.com"] : ["'none'"],
    "form-action": ["'self'", pay && "https://*.razorpay.com"],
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
