import type { Metadata } from "next";
import { notFound } from "next/navigation";
import kurta from "@/assets/photos/kurta-pink.webp";
import lehenga from "@/assets/photos/lehenga-red.webp";
import suit from "@/assets/photos/suit-blue.webp";
import { FormSample, ReplayReveal } from "@/components/design-system/samples";
import { Emblem } from "@/components/three-d/emblem";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { FramedCard, PhotoCard } from "@/components/ui/card";
import { IconButton } from "@/components/ui/icon-button";
import { ArrowIcon } from "@/components/ui/icons";
import { Notice } from "@/components/ui/notice";
import { PageHeading, Section, SectionHeading } from "@/components/ui/section";
import { TextButton, TextLink } from "@/components/ui/text-link";

export const metadata: Metadata = { title: "Design system", robots: { index: false } };

const brand = [["Midnight Aubergine", "bg-aubergine"], ["Porcelain Ivory", "bg-ivory"], ["Antique Gold", "bg-gold"], ["Dusty Rose", "bg-rose"], ["Champagne Silk", "bg-silk"], ["Warm Charcoal", "bg-charcoal"], ["White", "bg-white"]];
const roles = [
  ["Page", "bg-page"], ["Surface", "bg-surface"], ["Ink", "bg-ink"], ["Muted text", "bg-muted"],
  ["Accent", "bg-accent"], ["On accent", "bg-on-accent"], ["Line", "bg-line"], ["Problem", "bg-problem"],
];
const spaces = [["Section", "w-section"], ["Band", "w-band"], ["Below a heading", "w-head"], ["Between columns", "w-column"]];

function Swatches({ items }: { items: string[][] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-6 gap-y-7 sm:grid-cols-4">
      {items.map(([name, colour]) => (
        <li key={name}>
          <span className={`border-line block h-24 border ${colour}`} />
          <span className="mt-2.5 block">{name}</span>
        </li>
      ))}
    </ul>
  );
}

/** Every shared part on one page, for whoever works on the website. Not part of the live website. */
export default function DesignSystemPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <>
      <div className="wrap pt-page pb-section">
        <PageHeading title="Design system" lead="The parts every AFSAIRA page is made of. You see this page only when the website runs on your own computer." />
      </div>

      <Section seam space="band">
        <SectionHeading title="Colour" />
        <div className="mt-head grid gap-x-column gap-y-12 lg:grid-cols-2">
          <div><h3 className="display-3 mb-6">Brand</h3><Swatches items={brand} /></div>
          <div><h3 className="display-3 mb-6">In this theme</h3><Swatches items={roles} /></div>
        </div>
      </Section>

      <Section seam space="band">
        <SectionHeading title="Type" />
        <div className="mt-head space-y-8">
          <p className="display-1 font-serif">Handcrafted</p>
          <p className="display-2 font-serif">Made to your measurements</p>
          <p className="display-3 font-serif">A price you approve first</p>
          <p className="lead max-w-[60ch]">Lead text introduces a page or a section, one or two sentences long.</p>
          <p className="max-w-[60ch]">Body text is set in Manrope, never wider than about sixty letters.</p>
          <p className="text-muted caption">Caption text explains a picture or a field.</p>
        </div>
      </Section>

      <Section tone="aubergine" space="band">
        <SectionHeading title="Buttons and links" />
        <div className="mt-head flex flex-wrap items-center gap-x-7 gap-y-5">
          <ButtonLink href="/custom-stitching">Main step</ButtonLink>
          <Button variant="outline">Second step</Button>
          <Button size="small">Small</Button>
          <Button busy>Sending…</Button>
          <Button disabled>Not yet</Button>
          <TextLink href="/gallery">Text link</TextLink>
          <TextButton>Text button</TextButton>
          <IconButton framed label="Next"><ArrowIcon /></IconButton>
        </div>
      </Section>

      <Section space="band">
        <SectionHeading title="Cards and badges" />
        <ul className="mt-head grid gap-x-8 gap-y-14 sm:grid-cols-3">
          <li><PhotoCard photo={kurta} title="With a link" text="The whole card opens the page." href="/gallery" sizes="(min-width: 40rem) 30vw, 90vw" /></li>
          <li><PhotoCard photo={lehenga} title="With a badge" text="Asks the customer for something." badge={<Badge tone="solid">Needs your answer</Badge>} sizes="(min-width: 40rem) 30vw, 90vw" /></li>
          <li><PhotoCard photo={suit} title="Plain" text="Leans towards the mouse." turn="right" sizes="(min-width: 40rem) 30vw, 90vw" /><Badge className="mt-3">Sample</Badge></li>
        </ul>
        <FramedCard className="mt-head"><p className="display-3 font-serif">Framed, for one thing that stands apart.</p></FramedCard>
      </Section>

      <Section seam space="band">
        <SectionHeading title="Forms" />
        <Notice className="mt-8">A notice says something people should know before they go on.</Notice>
        <FormSample />
      </Section>

      <Section tone="silk" space="band">
        <SectionHeading title="Space" />
        <ul className="mt-head grid gap-6">
          {spaces.map(([name, width]) => (
            <li key={name} className="flex flex-wrap items-center gap-x-6 gap-y-2"><span className={`bg-accent h-4 ${width}`} />{name}</li>
          ))}
        </ul>
      </Section>

      <Section space="band" className="grid items-center gap-x-column gap-y-10 lg:grid-cols-2">
        <div>
          <SectionHeading title="Logo" />
          <p className="lead mt-5 max-w-[46ch]">Your artwork, unchanged, given thickness and light. It opens the homepage once in each visit.</p>
          <ReplayReveal />
        </div>
        <div data-tilt="deep" className="mx-auto w-3/4 max-w-sm"><Emblem width={400} alt="AFSAIRA emblem" /></div>
      </Section>
    </>
  );
}
