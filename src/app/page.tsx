import type { Metadata } from "next";
import { BrandIntro } from "@/components/home/brand-intro";
import { Collections } from "@/components/home/collections";
import { Gallery } from "@/components/home/gallery";
import { Hero } from "@/components/home/hero";
import { HowItWorks } from "@/components/home/how-it-works";
import { Reasons } from "@/components/home/reasons";
import { Social } from "@/components/home/social";
import { Stitching } from "@/components/home/stitching";
import { Testimonials } from "@/components/home/testimonials";

export const metadata: Metadata = { alternates: { canonical: "/" } };

/** Rebuilt when staff change the gallery, and once a day in any case. */
export const revalidate = 86400;

export default function HomePage() {
  return (
    <>
      <Hero />
      <BrandIntro />
      <Stitching />
      <Collections />
      <Gallery />
      <HowItWorks />
      <Reasons />
      <Testimonials />
      <Social />
    </>
  );
}
