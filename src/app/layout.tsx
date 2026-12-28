import type { Metadata } from "next";
import { Suspense } from "react";
import { Frame } from "@/components/layout/frame";
import { BagDrawer } from "@/components/shop/bag-drawer";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { TiltEffects } from "@/components/motion/tilt-effects";
import { RouteThread } from "@/components/layout/route-thread";
import { LogoReveal } from "@/components/layout/logo-reveal";
import { isIndexable, site } from "@/config/site";
import { headScript } from "@/lib/head-script";
import { cormorant, manrope } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.fullName, template: `%s | ${site.name}` },
  description: site.description,
  applicationName: site.name,
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: site.fullName,
    title: site.fullName,
    description: site.description,
  },
  twitter: { card: "summary_large_image" },
  robots: isIndexable ? undefined : { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en-IN"
      className={`${cormorant.variable} ${manrope.variable}`}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: headScript }} />
      </head>
      {/* Browser extensions add attributes of their own here before React starts */}
      <body suppressHydrationWarning>
        <a
          href="#main"
          className="bg-accent text-on-accent fixed top-3 left-3 z-50 -translate-y-24 px-5 py-3 focus:translate-y-0"
        >
          Skip to content
        </a>
        <Frame header={<><LogoReveal /><Header /></>} footer={<><Footer /><BagDrawer /></>}>{children}</Frame>
        <TiltEffects />
        <Suspense><RouteThread /></Suspense>
      </body>
    </html>
  );
}
