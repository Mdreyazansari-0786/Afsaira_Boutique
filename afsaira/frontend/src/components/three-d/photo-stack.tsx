import Image, { type StaticImageData } from "next/image";

export type StackPhoto = { image: StaticImageData; alt?: string; position?: string };

/**
 * Up to three photographs floating at different depths. The whole group tilts
 * with the pointer. A photograph that changes turns into place.
 */
export function PhotoStack({ photos, sizes, className = "" }: { photos: StackPhoto[]; sizes: string; className?: string }) {
  return (
    <div data-tilt="deep" className={`stack ${className}`}>
      {photos.slice(0, 3).map((photo, i) => (
        <div key={i} className={`stack-card stack-card-${i + 1}`}>
          <Image
            key={photo.image.src}
            src={photo.image}
            alt={photo.alt ?? ""}
            fill
            sizes={sizes}
            className="stack-photo object-cover"
            style={{ objectPosition: photo.position }}
          />
        </div>
      ))}
    </div>
  );
}
