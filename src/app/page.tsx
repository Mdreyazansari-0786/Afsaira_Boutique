import type { Metadata } from "next";
import { BrandIntro } from "@/components/home/brand-intro";
import { Craft } from "@/components/home/craft";
import { Gallery } from "@/components/home/gallery";
import { Girls } from "@/components/home/girls";
import { Hero } from "@/components/home/hero";
import { HowItWorks } from "@/components/home/how-it-works";
import { Occasions } from "@/components/home/occasions";
import { Social } from "@/components/home/social";
import { Stitching } from "@/components/home/stitching";
import { Testimonials } from "@/components/home/testimonials";
import { Women } from "@/components/home/women";

export const metadata: Metadata = { alternates: { canonical: "/" } };

/** Rebuilt when staff change the gallery, and once a day in any case. */
export const revalidate = 86400;

export default function HomePage() {
  return (
    <>
      <Hero />
      <BrandIntro />
      <Stitching />
      <Women />
      <Occasions />
      <Girls />
      <Gallery />
      <HowItWorks />
      <Craft />
      <Testimonials />
      <Social />
    </>
  );
}
