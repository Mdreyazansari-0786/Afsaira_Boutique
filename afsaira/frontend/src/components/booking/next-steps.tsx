import { Photo } from "@/components/ui/photo";
import type { StackPhoto } from "@/components/three-d/photo-stack";

type Step = { title: string; text: string; photo: StackPhoto };

/**
 * What follows, as three cards on hangers that swing gently on one gold rail.
 * All movement is CSS, in styles/shop.css under "Rail". On a phone the rail is
 * swiped sideways.
 */
export function NextSteps({ steps, label }: { steps: Step[]; label: string }) {
  return (
    <div className="rail" role="region" aria-label={label} tabIndex={0}>
      <ol className="rail-line">
        {steps.map(({ title, text, photo }, i) => (
          <li key={title} className="rail-item" style={{ "--i": i } as React.CSSProperties}>
            <svg aria-hidden="true" viewBox="0 0 200 64" className="rail-hanger">
              <path d="M100 34V24c0-3 9-4 9-12a9 9 0 0 0-18 0" />
              <path d="M100 34 6 60a4 4 0 0 0 1 4h186a4 4 0 0 0 1-4Z" />
            </svg>
            <div data-tilt="card" className="rail-card">
              <div className="rail-photo"><Photo photo={photo.image} alt="" fill blur sizes="(min-width: 48rem) 30vw, 78vw" className="object-cover" style={{ objectPosition: photo.position }} /></div>
              <div className="rail-words">
                <span aria-hidden="true" className="rail-number">{i + 1}</span>
                <h3 className="display-3">{title}</h3>
                <p className="text-muted mt-2">{text}</p>
              </div>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
