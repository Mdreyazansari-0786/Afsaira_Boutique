import "server-only";
import type { UploadApiResponse } from "cloudinary";
import { pictureLimits } from "@/lib/enquiry/options";
import { pictures } from "./services";

/** The first bytes of a file show what it really is; its name and type can lie. */
export function isPicture(bytes: Buffer) {
  const jpeg = bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]));
  const png = bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const webp = bytes.toString("latin1", 0, 4) === "RIFF" && bytes.toString("latin1", 8, 12) === "WEBP";
  return bytes.length <= pictureLimits.eachBytes && (jpeg || png || webp);
}

export type StoredPicture = { publicId: string; width: number; height: number; bytes: number; format: string };

const folder = (enquiryId: string) => `afsaira/enquiries/${enquiryId}`;

function storeOne(bytes: Buffer, enquiryId: string, index: number) {
  return new Promise<StoredPicture>((resolve, reject) => {
    const done = (error: unknown, result?: UploadApiResponse) => {
      if (error || !result) return reject(error ?? new Error("No answer from Cloudinary"));
      resolve({ publicId: result.public_id, width: result.width, height: result.height, bytes: result.bytes, format: result.format });
    };
    pictures.uploader
      .upload_stream(
        {
          // Private: opens only through a signed link made on the server
          type: "authenticated",
          resource_type: "image",
          public_id: `${folder(enquiryId)}/${index + 1}`,
          allowed_formats: ["jpg", "png", "webp"],
          // Saved again at a sensible size, which also drops hidden details such as location
          transformation: [{ width: 2000, height: 2000, crop: "limit" }],
          overwrite: true,
          timeout: 25_000,
        },
        done,
      )
      .end(bytes);
  });
}

/** Stores all pictures, or none: if one fails, the others are taken back. */
export async function storePictures(files: Buffer[], enquiryId: string) {
  const results = await Promise.allSettled(files.map((bytes, i) => storeOne(bytes, enquiryId, i)));
  const stored = results.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
  const failed = results.find((r) => r.status === "rejected");
  if (failed) {
    await removePictures(stored);
    throw failed.reason;
  }
  return stored;
}

export async function removePictures(stored: StoredPicture[]) {
  await Promise.allSettled(
    stored.map((p) => pictures.uploader.destroy(p.publicId, { type: "authenticated", resource_type: "image", invalidate: true })),
  );
}

/** Pictures for the public website: the gallery and the catalogue. */
export function storeWebsitePicture(bytes: Buffer, name: string) {
  return new Promise<{ publicId: string; url: string; width: number; height: number }>((resolve, reject) => {
    pictures.uploader
      .upload_stream(
        {
          type: "upload",
          resource_type: "image",
          public_id: `afsaira/${name}`,
          allowed_formats: ["jpg", "png", "webp"],
          transformation: [{ width: 2000, height: 2000, crop: "limit" }],
          overwrite: true,
          timeout: 25_000,
        },
        (error, result) =>
          error || !result
            ? reject(error ?? new Error("No answer from Cloudinary"))
            : resolve({ publicId: result.public_id, url: result.secure_url, width: result.width, height: result.height }),
      )
      .end(bytes);
  });
}

/** A failure here only leaves an unused file behind, so it does not stop the work. */
export async function removeWebsitePicture(publicId: string) {
  await pictures.uploader.destroy(publicId, { type: "upload", resource_type: "image", invalidate: true }).catch(() => {});
}
