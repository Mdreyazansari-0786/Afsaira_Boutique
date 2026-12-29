// A stand-in for Cloudinary on this computer: it checks signatures, keeps
// pictures in memory and hands them back, private ones only through signed links.
import { createHash } from "node:crypto";
import { createServer } from "node:http";

const SECRET = "test-secret";
export const cloudinaryUrl = (port) => `cloudinary://test-key:${SECRET}@test-cloud?upload_prefix=http://localhost:${port}`;

const unsigned = ["file", "signature", "api_key", "resource_type", "cloud_name"];
const isSigned = (fields) => {
  const text = Object.keys(fields).filter((k) => !unsigned.includes(k)).sort().map((k) => `${k}=${fields[k]}`).join("&");
  return createHash("sha1").update(text + SECRET).digest("hex") === fields.signature;
};

export async function startCloudinary(port) {
  const cloud = { uploads: new Map(), removed: [], failing: false, server: null };
  cloud.server = createServer(async (request, response) => {
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    const body = Buffer.concat(chunks);
    const url = new URL(request.url, "http://localhost");
    const send = (status, value) => response.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify(value));

    if (request.method === "GET") {
      const fields = Object.fromEntries(url.searchParams);
      // Website pictures are public, whatever size is asked for. Private ones need a signed link.
      const open = cloud.uploads.get(url.pathname.match(/^\/image\/upload\/(?:[^/]+\/)?v1\/(.+)\.jpg$/)?.[1]);
      if (open?.fields.type === "upload") return response.writeHead(200, { "Content-Type": "image/jpeg" }).end(open.bytes);
      const picture = cloud.uploads.get(fields.public_id);
      if (!isSigned(fields) || Number(fields.expires_at) < Date.now() / 1000) return send(401, { error: { message: "Invalid link" } });
      return picture ? response.writeHead(200, { "Content-Type": "image/jpeg" }).end(picture.bytes) : send(404, {});
    }

    const type = request.headers["content-type"] ?? "";
    const fields = {};
    let bytes = Buffer.alloc(0);
    if (type.startsWith("multipart")) {
      const boundary = `--${type.split("boundary=")[1]}`;
      let at = body.indexOf(boundary);
      while (at >= 0) {
        const next = body.indexOf(boundary, at + boundary.length);
        if (next < 0) break;
        const part = body.subarray(at + boundary.length + 2, next - 2);
        const split = part.indexOf("\r\n\r\n");
        const name = part.toString("latin1", 0, split).match(/name="([^"]+)"/)?.[1];
        if (name === "file") bytes = Buffer.from(part.subarray(split + 4));
        else if (name) fields[name] = part.toString("utf8", split + 4);
        at = next;
      }
    } else Object.assign(fields, Object.fromEntries(new URLSearchParams(body.toString())));

    if (!isSigned(fields)) return send(401, { error: { message: "Invalid Signature" } });
    if (url.pathname.endsWith("/destroy")) {
      if (cloud.failing) return send(500, { error: { message: "Storage is down" } });
      cloud.removed.push(fields.public_id);
      cloud.uploads.delete(fields.public_id);
      return send(200, { result: "ok" });
    }
    if (cloud.failing) return send(500, { error: { message: "Storage is down" } });
    // Like the real one: without "overwrite", a picture that is there already stays as it is
    if (fields.overwrite !== "false" || !cloud.uploads.has(fields.public_id)) cloud.uploads.set(fields.public_id, { fields, bytes });
    send(200, { public_id: fields.public_id, width: 10, height: 10, bytes: bytes.length, format: "jpg", secure_url: `http://localhost:${port}/image/upload/v1/${fields.public_id}.jpg` });
  });
  await new Promise((resolve, reject) => cloud.server.once("error", reject).listen(port, resolve));
  return cloud;
}
