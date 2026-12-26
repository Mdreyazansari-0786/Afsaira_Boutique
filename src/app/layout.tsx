import type { Metadata, Viewport } from "next";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { TiltEffects } from "@/components/motion/tilt-effects";
import { LogoReveal } from "@/components/layout/logo-reveal";
import { isIndexable, site } from "@/config/site";
import { headScript } from "@/lib/head-script";
import { bodoni, instrument } from "./fonts";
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

export const viewport: Viewport = {
  themeColor: "#f7f3eb",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en-IN"
      className={`${bodoni.variable} ${instrument.variable}`}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: headScript }} />
      </head>
      <body>
        <a
          href="#main"
          className="bg-accent text-on-accent fixed top-3 left-3 z-50 -translate-y-24 px-5 py-3 focus:translate-y-0"
        >
          Skip to content
        </a>
        <LogoReveal />
        <Header />
        <main id="main" tabIndex={-1} className="outline-none">
          {children}
        </main>
        <Footer />
        <TiltEffects />
      </body>
    </html>
  );
}
