import { PhotoFrame } from "@/components/ui/card";
import { TextLink } from "@/components/ui/text-link";
import { intro, sampleNote, signature } from "@/content/home";

type Chapter = { title: string; text: string; link: { label: string; href: string } };

function Words({ title, text, link, className = "" }: Chapter & { className?: string }) {
  return (
    <div className={className}>
      <h3 data-lines className="display-2">{title}</h3>
      <div data-reveal>
        <p className="lead mt-5 max-w-[36ch]">{text}</p>
        <TextLink href={link.href} className="mt-4">{link.label}</TextLink>
      </div>
    </div>
  );
}

/**
 * The collection as the pages of a magazine. Every chapter has a layout of its
 * own; none of them is a card in a grid.
 */
export function Signature() {
  const { bridal, ethnic, festive, bespoke, contemporary } = signature.chapters;
  const { girls } = signature;
  return (
    <section id="collection" className="overflow-x-clip pt-section pb-section">
      <div className="wrap spread">
        <p data-words className="display-2 font-serif col-span-full lg:col-span-9">{intro.statement}</p>
        <div data-reveal className="col-span-full lg:col-span-4 lg:col-start-9">
          <p className="lead max-w-[44ch]">{intro.text}</p>
          <TextLink href={intro.link.href} className="mt-4">{intro.link.label}</TextLink>
        </div>
      </div>

      <h2 data-lines className="wrap display-3 mt-section italic">{signature.title}</h2>

      {/* Bridal: runs off the left edge, almost as tall as the screen */}
      <div className="wrap spread mt-6 items-end">
        <div data-unveil className="bleed-left col-span-full lg:col-span-7">
          <PhotoFrame photo={bridal.photo.image} alt={bridal.photo.alt} position={bridal.photo.position} sizes="(min-width: 64rem) 62vw, 95vw" shape="aspect-4/5 lg:aspect-auto lg:h-[112svh] lg:max-h-[78rem]" drift />
        </div>
        <Words {...bridal} className="col-span-full lg:col-span-5 lg:pb-band lg:pl-4" />
      </div>

      {/* Ethnic: the words lead, the detail hangs below them */}
      <div className="wrap spread mt-section">
        <div className="order-2 col-span-full flex flex-col gap-y-head lg:order-1 lg:col-span-6 lg:justify-between">
          <Words {...ethnic} className="lg:pt-band" />
          <div data-unveil className="ml-auto w-3/5 lg:mr-[12%] lg:w-1/2">
            <PhotoFrame photo={ethnic.detail.image} alt={ethnic.detail.alt} sizes="(min-width: 64rem) 24vw, 56vw" shape="aspect-4/3" />
          </div>
        </div>
        <div data-unveil className="order-1 col-span-full ml-[12%] lg:order-2 lg:col-span-5 lg:col-start-8 lg:ml-0">
          <PhotoFrame photo={ethnic.photo.image} alt={ethnic.photo.alt} position={ethnic.photo.position} sizes="(min-width: 64rem) 40vw, 82vw" shape="aspect-2/3" drift />
        </div>
      </div>

      {/* Festive: one word on each side of the picture */}
      <div className="wrap festive mt-section">
        <h3 className="festive-title font-serif">
          <span data-lines>{festive.title[0]} </span>
          <span data-lines>{festive.title[1]}</span>
        </h3>
        <div data-unveil className="festive-photo">
          <PhotoFrame photo={festive.photo.image} alt={festive.photo.alt} position={festive.photo.position} sizes="(min-width: 64rem) 46vw, 90vw" shape="aspect-4/5" drift />
        </div>
        <div data-reveal className="festive-text">
          <p className="lead max-w-[26ch]">{festive.text}</p>
          <TextLink href={festive.link.href} className="mt-4">{festive.link.label}</TextLink>
        </div>
      </div>

      {/* Bespoke and contemporary: a pair at two heights */}
      <div className="wrap spread mt-section">
        <div className="col-span-full mr-[18%] sm:col-span-4 sm:mr-0 lg:col-span-4">
          <div data-unveil><PhotoFrame photo={bespoke.photo.image} alt={bespoke.photo.alt} sizes="(min-width: 40rem) 32vw, 78vw" shape="aspect-3/4" /></div>
          <Words {...bespoke} className="mt-8" />
        </div>
        <div className="col-span-full sm:col-span-8 sm:mt-section lg:col-span-7 lg:col-start-6">
          <div data-unveil className="bleed-right"><PhotoFrame photo={contemporary.photo.image} alt={contemporary.photo.alt} position={contemporary.photo.position} sizes="(min-width: 40rem) 60vw, 95vw" shape="aspect-4/5 lg:aspect-square" drift /></div>
          <Words {...contemporary} className="mt-8" />
        </div>
      </div>

      {/* Girls: a quiet closing note, shown with fabric only */}
      <div className="wrap mt-section">
        <div className="border-line spread items-center border-t pt-12">
          <div data-unveil className="col-span-full sm:col-span-5 lg:col-span-4">
            <PhotoFrame photo={girls.photo.image} alt={girls.photo.alt} sizes="(min-width: 40rem) 32vw, 90vw" shape="aspect-3/2" />
          </div>
          <div data-reveal className="col-span-full sm:col-span-7 lg:col-span-5 lg:col-start-6">
            <h3 className="display-3">{girls.title}</h3>
            <p className="text-muted mt-3 max-w-[52ch]">{girls.text}</p>
            <TextLink href={girls.link.href} className="mt-3">{girls.link.label}</TextLink>
          </div>
        </div>
        <p className="text-muted caption mt-10">{sampleNote}</p>
      </div>
    </section>
  );
}
