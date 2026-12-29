import { pictureLimits } from "@/shared/enquiry/options";

/**
 * Makes a photograph small enough to send, on the customer's own device.
 * Redrawing it also leaves out hidden details such as where it was taken.
 */
export async function shrinkPicture(file: File): Promise<Blob | null> {
  try {
    const source = await createImageBitmap(file, { imageOrientation: "from-image" });
    for (const [side, quality] of [[1600, 0.82], [1400, 0.7], [1100, 0.6]] as const) {
      const scale = Math.min(1, side / Math.max(source.width, source.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(source.width * scale));
      canvas.height = Math.max(1, Math.round(source.height * scale));
      const context = canvas.getContext("2d");
      if (!context) return null;
      context.fillStyle = "#fff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(source, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
      if (blob && blob.size <= pictureLimits.eachBytes) return blob;
    }
  } catch {
    // Not a picture this browser can open
  }
  return null;
}

/** A very small copy to show on the page. It is kept in this tab only. */
export async function thumbnail(blob: Blob): Promise<string> {
  const source = await createImageBitmap(blob);
  const scale = Math.min(1, 360 / Math.max(source.width, source.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(source.width * scale));
  canvas.height = Math.max(1, Math.round(source.height * scale));
  canvas.getContext("2d")?.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.72);
}
