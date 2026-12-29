// The script that prepares a computer. Uses an invented key, a copy of the folders and no network.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { generateKeyPairSync } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { parseEnv } from "node:util";

const privateKey = generateKeyPairSync("rsa", { modulusLength: 2048 }).privateKey.export({ type: "pkcs8", format: "pem" });
const key = { type: "service_account", project_id: "sample-project", client_email: "sample@sample-project.iam.gserviceaccount.com", private_key: privateKey };
const oneLine = `"${privateKey.replace(/\n/g, "\\n")}"`;

function place() {
  const root = mkdtempSync(join(tmpdir(), "afsaira-"));
  const backend = join(root, "afsaira/backend");
  mkdirSync(join(backend, "scripts"), { recursive: true });
  mkdirSync(join(root, "afsaira/frontend"));
  copyFileSync("scripts/setup.mjs", join(backend, "scripts/setup.mjs"));
  copyFileSync(".env.example", join(backend, ".env.example"));
  copyFileSync("../frontend/.env.example", join(root, "afsaira/frontend/.env.example"));
  const env = { ...process.env, INIT_CWD: undefined };
  delete env.INIT_CWD;
  return {
    root, backend,
    run: (...args) => spawnSync(process.execPath, ["scripts/setup.mjs", ...args, "--offline"], { cwd: backend, env, encoding: "utf8" }),
    server: () => parseEnv(readFileSync(join(backend, ".env"), "utf8")),
    website: () => readFileSync(join(root, "afsaira/frontend/.env.local"), "utf8"),
  };
}
const secret = (said) => said.includes("PRIVATE KEY") || said.includes(privateKey.slice(40, 90));

test("the key file becomes settings, and later answers are kept", () => {
  const { root, backend, run, server, website } = place();
  writeFileSync(join(root, "key.json"), JSON.stringify(key));
  const said = run("../../key.json");
  assert.equal(said.status, 0, said.stderr);
  assert.ok(!secret(said.stdout + said.stderr));
  assert.match(said.stdout, /inside the project folder/);
  const first = server();
  assert.equal(first.FIREBASE_PROJECT_ID, "sample-project");
  assert.equal(first.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n"), privateKey);
  assert.match(first.CRON_SECRET, /^[0-9a-f]{48}$/);
  assert.deepEqual([first.PORT, first.FRONTEND_URL, first.ACCOUNTS_OPEN], ["5000", "http://localhost:3000", "false"]);

  writeFileSync(join(backend, ".env"), readFileSync(join(backend, ".env"), "utf8").replace("CLOUDINARY_URL=", () => "CLOUDINARY_URL=cloudinary://a:$&b@c"));
  run("../../key.json");
  run();
  assert.deepEqual(server(), { ...first, CLOUDINARY_URL: "cloudinary://a:$&b@c" });
  // Nothing private reaches the website's own settings
  assert.equal(parseEnv(website()).NEXT_PUBLIC_API_URL, "http://localhost:5000/api");
  assert.ok(!secret(website()) && !/^(FIREBASE|CLOUDINARY|CRON|RAZORPAY)/m.test(website()));
});

test("settings of the website before the split are taken over once, and left where they are", () => {
  const { root, run, server, website } = place();
  const old = `NEXT_PUBLIC_SITE_URL=https://shop.example\r\nSITE_INDEXABLE=true\r\nFIREBASE_PROJECT_ID=sample-project\r\nFIREBASE_CLIENT_EMAIL=a@b.example\r\nFIREBASE_PRIVATE_KEY=${oneLine}\r\nFIREBASE_WEB_API_KEY=web\r\nCLOUDINARY_URL=cloudinary://k:s@c\r\nCRON_SECRET=old-secret\r\nACCOUNTS_OPEN=true\r\nMESSAGES_OPEN=true\r\nRESEND_API_KEY=\r\nUNKNOWN=x\r\n`;
  writeFileSync(join(root, ".env.live"), old);
  writeFileSync(join(root, ".env.local"), "FIREBASE_WEB_API_KEY=older\nEMAIL_REPLY_TO=hello@shop.example\n");
  const said = run();
  assert.match(said.stdout, /from \.env\.live and \.env\.local/);
  assert.ok(!secret(said.stdout) && !said.stdout.includes("old-secret"));
  const now = server();
  assert.deepEqual([now.FIREBASE_WEB_API_KEY, now.CLOUDINARY_URL, now.CRON_SECRET, now.EMAIL_REPLY_TO, now.MESSAGES_OPEN], ["web", "cloudinary://k:s@c", "old-secret", "hello@shop.example", "true"]);
  assert.equal(now.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n"), privateKey);
  assert.equal(now.ACCOUNTS_OPEN, "false", "opened only once every service has answered");
  assert.ok(!("UNKNOWN" in now) && !("NEXT_PUBLIC_SITE_URL" in now));
  assert.equal(parseEnv(website()).SITE_INDEXABLE, "false");
  assert.equal(readFileSync(join(root, ".env.live"), "utf8"), old);
});

test("another file is refused and nothing is written", () => {
  const { root, backend, run } = place();
  writeFileSync(join(root, "other.json"), "{}");
  assert.match(run("../../other.json").stderr, /not a Firebase private key/);
  assert.match(run("nowhere.json").stderr, /Could not read/);
  assert.equal(existsSync(join(backend, ".env")), false);
});
