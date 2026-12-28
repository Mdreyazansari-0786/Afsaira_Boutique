import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ActionButton } from "@/components/admin/action-button";
import { FilmUpload } from "@/components/admin/film-upload";
import { PictureUpload } from "@/components/admin/picture-upload";
import { HomepageForm } from "@/components/admin/settings-forms";
import { AdminPage, Fold, Panel } from "@/components/admin/ui";
import { Photo } from "@/components/ui/photo";
import { hero } from "@/content/home";
import { requireStaff } from "@/lib/server/admin/staff";
import { filmAt, filmLimits, filmStill } from "@/lib/server/film";
import { readSettings } from "@/lib/server/site-settings";

export const metadata: Metadata = { title: "Homepage" };

export default async function HomepageAdminPage() {
  await requireStaff("/admin/homepage", "website");
  const { film, filmTall, poster, saved: _saved, ...words } = await readSettings("homepage");
  const films = [
    { shape: "wide" as const, title: "For computers", text: "Wide, 16 by 9.", film, sample: hero.film.wide, still: hero.still.wide, ratio: "aspect-video" },
    { shape: "tall" as const, title: "For phones", text: "Tall, 9 by 16. Without one, phones show the middle of the wide film.", film: filmTall, sample: hero.film.tall, still: hero.still.tall, ratio: "aspect-3/4 max-w-72" },
  ];
  return (
    <AdminPage title="Homepage" lead={<p>What visitors see first. Changes show as soon as you save. <Link href="/" className="stitch-link" data-on="">Open the homepage</Link></p>}>
      <Panel title="Campaign film" className="mt-10">
        <p className="text-muted mb-6 max-w-[62ch]">MP4, MOV or WebM, up to {filmLimits.seconds} seconds and {filmLimits.bytes / 1e6} MB. It plays silently in a loop, so 10 to 20 seconds are plenty. Everyone in it must have agreed.</p>
        <div className="grid gap-x-14 gap-y-12 lg:grid-cols-2">
          {films.map(({ shape, title, text, film: own, sample, still, ratio }) => (
            <section key={shape}>
              <h3 className="font-serif text-xl">{title}</h3>
              <p className="text-muted caption mb-4">{text} {own ? "Yours is showing." : shape === "tall" && film ? "None yet." : "A sample film is showing."}</p>
              <video
                key={own?.url ?? "sample"} className={`bg-studio w-full object-cover ${ratio}`} controls muted playsInline preload="none"
                poster={own ? filmStill(own.url, true) : still.src} src={own ? filmAt(own.url, true) : sample}
              >Your browser cannot play this film.</video>
              <div className="mt-4"><FilmUpload shape={shape} label={own ? "Upload another" : "Upload a film"} has={Boolean(own)} most={filmLimits.bytes} /></div>
            </section>
          ))}
        </div>
      </Panel>
      <Panel title="Still picture" className="mt-16">
        <div className="grid gap-x-14 gap-y-8 lg:grid-cols-2">
          <div>
            <div className="relative aspect-video overflow-hidden">
              {poster ? <Photo photo={{ src: poster.url, width: poster.width, height: poster.height }} alt="" fill sizes="(min-width: 64rem) 40vw, 90vw" className="object-cover" /> : <Image src={film ? filmStill(film.url) : hero.still.wide.src} unoptimized={Boolean(film)} alt="" fill sizes="(min-width: 64rem) 40vw, 90vw" className="object-cover" />}
            </div>
            <p className="text-muted caption mt-3 max-w-[56ch]">Shown while the film loads, and instead of it to visitors who asked for less motion or to save data. {poster ? "Yours is showing." : film ? "The first picture of your film is showing." : "A sample is showing."}</p>
            {poster && <ActionButton action="homepage.poster-off" data={{}} label="Take it off" look="quiet" />}
          </div>
          <Fold label={poster ? "Upload another picture" : "Upload a picture"}><PictureUpload kind="poster" submit="Use this picture" done="Saved. The homepage shows it now." /></Fold>
        </div>
      </Panel>
      <Panel title="Words, banner and sections" className="mt-16"><HomepageForm start={words} /></Panel>
    </AdminPage>
  );
}
