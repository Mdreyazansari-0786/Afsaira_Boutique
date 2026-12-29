"use client";

import Image from "next/image";
import type { Photograph } from "@/content/gallery";

/** Asks Cloudinary for the size and format that suit the visitor's screen. */
const fromCloudinary = ({ src, width }: { src: string; width: number }) => src.replace("/upload/", `/upload/f_auto,q_auto,c_limit,w_${width}/`);

type Props = Omit<React.ComponentProps<typeof Image>, "src" | "loader" | "width" | "height" | "placeholder"> & { photo: Photograph; blur?: boolean };

/** Shows a photograph from this project or one uploaded under /admin, in the same way. */
export function Photo({ photo, blur, fill, alt, ...rest }: Props) {
  const uploaded = photo.src.startsWith("http");
  const size = fill ? { fill } : { width: photo.width, height: photo.height };
  return (
    <Image
      {...rest} {...size} alt={alt} src={photo.src} loader={uploaded ? fromCloudinary : undefined}
      {...(blur && photo.blurDataURL ? { placeholder: "blur", blurDataURL: photo.blurDataURL } : {})}
    />
  );
}
