import "server-only";
import { Timestamp } from "firebase-admin/firestore";
import { revalidatePath } from "next/cache";
import { cache } from "react";
import { site } from "@/config/site";
import { settingShapes, startingSettings, type SettingName, type Settings } from "@/lib/settings";
import { record } from "./activity";
import type { Staff } from "./admin/staff";
import { logFailure } from "./request";
import { database, firebaseIsSetUp } from "./services";

/** What the owner has set under /admin, or the starting values. */

/** Details written into config/site.ts count until the owner saves their own. */
const starting: Settings = { ...startingSettings, store: { ...site.contact, instagram: site.social.instagram, map: null } };
const ref = (name: SettingName) => database().collection("settings").doc(name);

const understood = <N extends SettingName>(name: N, stored: unknown): Settings[N] | null => {
  const parsed = settingShapes[name].safeParse(stored);
  // A record from an older version may lack a field that was added later
  return parsed.success ? (parsed.data as Settings[N]) : ((settingShapes[name].safeParse({ ...starting[name], ...(stored as object) }).data as Settings[N] | undefined) ?? null);
};

/** Read once for each page, however many parts of it ask. */
export const readSettings = cache(async <N extends SettingName>(name: N): Promise<Settings[N] & { saved: boolean }> => {
  const usual = { ...starting[name], saved: false };
  if (!firebaseIsSetUp()) return usual;
  let doc;
  try {
    doc = await ref(name).get();
  } catch (error) {
    // The page is worth more than its settings: only a rule about money must not be guessed
    if (name === "shop") throw error;
    logFailure(`Settings for ${name} not read`, error);
    return usual;
  }
  const values = doc.exists ? understood(name, doc.get("values")) : null;
  return values ? { ...values, saved: true } : usual;
}) as <N extends SettingName>(name: N) => Promise<Settings[N] & { saved: boolean }>;

const words: Record<SettingName, string> = {
  store: "store details", shop: "shop settings", booking: "appointment times", areas: "service areas", homepage: "homepage", gallery: "gallery slideshow", notifications: "notification settings",
};
/** `values` has been checked. What a form leaves out, such as the film, stays as it is. */
export async function saveSettings<N extends SettingName>(staff: Staff, name: N, values: Partial<Settings[N]>) {
  await database().runTransaction(async (t) => {
    const before = await t.get(ref(name));
    t.set(ref(name), { values: { ...((before.get("values") as object | undefined) ?? (name === "homepage" ? starting[name] : {})), ...values }, by: staff.name, updatedAt: Timestamp.now() });
    record(t, staff, `Changed the ${words[name]}`);
  });
  // The store's details stand at the foot of every page
  if (name === "store") revalidatePath("/", "layout");
  else for (const path of ({ homepage: ["/"], gallery: ["/", "/gallery"], areas: ["/shop"] } as Partial<Record<SettingName, string[]>>)[name] ?? []) revalidatePath(path);
  return "saved";
}
