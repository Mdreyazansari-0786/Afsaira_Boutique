import type { z } from "@/shared/zod";
import type { ActionData, showcaseUpload } from "@/shared/admin/shapes";
import { filmLimits, filmSizes } from "@/shared/film";
import type { Settings } from "@/shared/settings";
import type { Staff } from "./admin/staff";
import { removeWebsitePicture, storeWebsitePicture } from "./pictures";
import { env, pictures } from "./services";
import { readSettings, saveSettings } from "./site-settings";

/**
 * The homepage film. It is too large to pass through our own server, so the
 * browser sends it straight to Cloudinary with a ticket that is good for one
 * file under one name. The film counts only once we have looked at it there.
 */

export function filmTicket(id: string) {
  const config = pictures.config();
  const fields = { public_id: `afsaira/film/${id}`, timestamp: Math.floor(Date.now() / 1000), overwrite: "false", allowed_formats: "mp4,mov,webm", eager: `${filmSizes.wide}/f_mp4|${filmSizes.small}/f_mp4`, eager_async: "true" };
  const signature = pictures.utils.api_sign_request(fields, config.api_secret as string);
  const base = env("CLOUDINARY_URL")?.match(/upload_prefix=([^&]+)/)?.[1] ?? "https://api.cloudinary.com";
  return { url: `${base}/v1_1/${config.cloud_name}/video/upload`, fields: { ...fields, api_key: config.api_key as string, signature }, publicId: fields.public_id };
}


export async function setFilm(staff: Staff, { shape, publicId }: ActionData<"homepage.film">) {
  let film: Settings["homepage"]["film"] = null;
  if (publicId) {
    const seen = (await pictures.api.resource(publicId, { resource_type: "video" }).catch(() => null)) as { secure_url?: string; bytes?: number; duration?: number } | null;
    if (!seen?.secure_url) return "film-missing";
    if ((seen.bytes ?? 0) > filmLimits.bytes || (seen.duration ?? 0) > filmLimits.seconds) {
      await drop(publicId);
      return "film-too-long";
    }
    film = { publicId, url: seen.secure_url };
  }
  const field = shape === "wide" ? "film" : "filmTall";
  const before = (await readSettings("homepage"))[field];
  await saveSettings(staff, "homepage", { [field]: film });
  if (before && before.publicId !== publicId) await drop(before.publicId);
  return "saved";
}
/** A failure here only leaves an unused file behind. */
const drop = (publicId: string) => pictures.uploader.destroy(publicId, { type: "upload", resource_type: "video", invalidate: true }).catch(() => {});

export async function setPoster(staff: Staff, { id }: Extract<z.output<typeof showcaseUpload>, { kind: "poster" }>, bytes: Buffer) {
  const { poster } = await readSettings("homepage");
  const stored = await storeWebsitePicture(bytes, `poster/${id}`);
  await saveSettings(staff, "homepage", { poster: { publicId: stored.publicId, url: stored.url, width: stored.width, height: stored.height } });
  if (poster && poster.publicId !== stored.publicId) await removeWebsitePicture(poster.publicId);
  return "saved";
}
export async function dropPoster(staff: Staff) {
  const { poster } = await readSettings("homepage");
  await saveSettings(staff, "homepage", { poster: null });
  if (poster) await removeWebsitePicture(poster.publicId);
  return "saved";
}
