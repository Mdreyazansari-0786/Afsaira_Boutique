import { pictureLimits } from "@/shared/enquiry/options";
import { apiUrl } from "@/lib/api/address";
import { readDraft, savePictures, type Picture } from "./draft-store";
import { shrinkPicture, thumbnail } from "./shrink-picture";

/**
 * Sends pictures to our own server, one by one. They go on uploading while the
 * customer fills in the rest.
 */
const problems: Record<string, string> = {
  closed: "Online booking is not switched on, so it was not uploaded.",
  "too-large": "Too large to upload.",
  "bad-picture": "Not a picture we can read.",
  "too-many": "Too many pictures from this connection. Try again in an hour.",
  used: "Already sent with another booking. Remove it and add it again.",
  "no-permit": "Your browser did not keep our upload permission. Allow cookies for this website, then try again.",
  "not-saved": "Could not be stored. Please try again.",
  offline: "The connection was lost. Please try again.",
};

/** Kept in memory for another try. Gone after a reload, like anything that is not stored. */
const waiting = new Map<string, Blob>();
const running = new Map<string, XMLHttpRequest>();

const change = (id: string, to: Partial<Picture>) => savePictures((now) => now.map((p) => (p.id === id ? { ...p, ...to } : p)));

/**
 * Our server lets a browser upload only after consent. It answers with a cookie
 * that scripts cannot read, and that ties the pictures to this browser. Asked
 * for once, also when several pictures are added together.
 */
let permit: Promise<string> | null = null;
function askPermit() {
  permit ??= fetch(apiUrl("/stitching/pictures"), {
    credentials: "include",
    method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ consent: true }), signal: AbortSignal.timeout(30_000),
  }).then(
    async (response) => (response.ok ? "" : (((await response.json().catch(() => null)) as { code?: string } | null)?.code ?? "not-saved")),
    () => "offline",
  ).then((problem) => {
    if (problem) permit = null;
    return problem;
  });
  return permit;
}

export async function sendPicture(id: string, again = false) {
  const blob = waiting.get(id);
  if (!blob) return change(id, { state: "failed", problem: "Remove it and add it again." });
  const body = new FormData();
  body.set("id", id);
  body.set("picture", blob, "picture.jpg");
  change(id, { state: "sending", progress: 0, problem: undefined });
  const refused = await askPermit();
  // Removed while we were asking
  if (!waiting.has(id)) return;
  if (refused) return change(id, { state: "failed", problem: problems[refused] ?? problems["not-saved"] });

  // fetch cannot report how much has been sent
  const request = new XMLHttpRequest();
  running.set(id, request);
  const end = (code: string) => {
    running.delete(id);
    // The permission ran out while the page stood open: ask for a new one, once
    if (code === "no-permit") permit = null;
    if (code === "no-permit" && !again) return void sendPicture(id, true);
    if (code) return change(id, { state: "failed", problem: problems[code] ?? problems["not-saved"] });
    waiting.delete(id);
    change(id, { state: "stored", progress: 100 });
  };
  request.upload.onprogress = (event) => event.lengthComputable && change(id, { progress: Math.round((event.loaded / event.total) * 100) });
  // Everything has left this device, but nothing is promised until the server answers
  request.upload.onload = () => change(id, { state: "checking", progress: 100 });
  request.onload = () => {
    const answer = request.response as { id?: string; code?: string } | null;
    end(request.status === 201 && answer?.id === id ? "" : (answer?.code ?? "not-saved"));
  };
  request.onerror = request.ontimeout = () => end("offline");
  request.open("POST", apiUrl("/stitching/pictures"));
  request.withCredentials = true;
  request.responseType = "json";
  request.timeout = 90_000;
  request.send(body);
}

/** Checks and uploads new files. Returns what went wrong, one line per file. */
export async function addPictures(files: File[]) {
  const wrong: string[] = [];
  for (const file of files) {
    if (readDraft().pictures.length >= pictureLimits.count) {
      wrong.push(`You can add ${pictureLimits.count} pictures. The rest were left out.`);
      break;
    }
    // Some phones do not name the type. Opening the picture then decides.
    if (file.type && !(pictureLimits.types as readonly string[]).includes(file.type)) {
      wrong.push(`${file.name} is not a JPG, PNG or WebP picture.`);
      continue;
    }
    if (file.size > pictureLimits.originalBytes) {
      wrong.push(`${file.name} is larger than ${pictureLimits.originalBytes / 1e6} MB.`);
      continue;
    }
    const blob = await shrinkPicture(file);
    const thumb = blob && (await thumbnail(blob).catch(() => ""));
    if (!blob || !thumb) {
      wrong.push(`${file.name} could not be opened. Try another copy of it.`);
      continue;
    }
    const id = crypto.randomUUID();
    waiting.set(id, blob);
    savePictures((now) => [...now, { id, name: file.name, thumb, state: "sending" as const, progress: 0 }].slice(0, pictureLimits.count));
    void sendPicture(id);
  }
  return wrong;
}

/** Takes a picture out of the form and off our storage. If that request is lost, the picture is deleted after a day. */
export function removePicture(id: string) {
  running.get(id)?.abort();
  running.delete(id);
  waiting.delete(id);
  savePictures((now) => now.filter((p) => p.id !== id));
  void fetch(apiUrl("/stitching/pictures"), {
    credentials: "include",
    method: "DELETE", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }),
  }).catch(() => {});
}

/** The server no longer has these, for example when the page stood open for more than a day. */
export function markMissing(ids: string[]) {
  savePictures((now) => now.map((p) => (ids.includes(p.id) ? { ...p, state: "failed", problem: "No longer stored. Remove it and add it again." } : p)));
}
