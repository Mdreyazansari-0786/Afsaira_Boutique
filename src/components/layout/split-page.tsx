import { Photo } from "@/components/ui/photo";
import type { StackPhoto } from "@/components/three-d/photo-stack";

type Props = {
  photo: StackPhoto;
  /** A smaller photograph in front of the large one. It leans towards the mouse. */
  detail?: StackPhoto;
  /** On phones: the picture below the words, or a low band above them for pages with a form. */
  phone?: "below" | "band";
  children: React.ReactNode;
};

/**
 * Words on one side, a tall photograph running off the page on the other. Used
 * to open the collections, contact, sign-in, tracking and message pages.
 */
export function SplitPage({ photo, detail, phone = "below", children }: Props) {
  const band = phone === "band";
  return (
    <section className="relative flex flex-col overflow-x-clip">
      <div className="wrap lg:grid lg:min-h-[max(100svh,42rem)] lg:grid-cols-12">
        <div className={`flex flex-col lg:col-span-6 lg:pt-28 lg:pb-16 ${band ? "pt-10 pb-section" : "pt-28 pb-12"}`}>{children}</div>
      </div>
      <div className={`split-picture lg:h-auto ${band ? "order-first mt-18 h-[26svh] min-h-44 lg:mt-0" : "aspect-4/5 max-h-[86svh] sm:aspect-4/3 lg:aspect-auto lg:max-h-none"}`}>
        <div className="split-photo">
          <Photo photo={photo.image} alt={photo.alt ?? ""} fill blur preload fetchPriority="high" sizes="(min-width: 64rem) 46vw, 100vw" className="object-cover" style={{ objectPosition: photo.position }} />
        </div>
        {detail && (
          <div className={`split-detail ${band ? "max-lg:hidden" : ""}`}>
            <div data-tilt="card" className="split-card">
              <Photo photo={detail.image} alt={detail.alt ?? ""} fill blur sizes="(min-width: 64rem) 16vw, 36vw" className="object-cover" style={{ objectPosition: detail.position }} />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
