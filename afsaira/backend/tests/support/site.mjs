import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const folder = (name) => fileURLToPath(new URL(`../../../${name}`, import.meta.url));
/** The API stands a thousand doors further on, so that each test file has both programs to itself. */
export const apiOf = (site) => site.replace(/:(\d+)$/, (_, port) => `:${Number(port) + 1000}`);

const start = (cwd, program, env, ready) =>
  new Promise((resolve, reject) => {
    const child = spawn(process.execPath, program, { cwd, env: { ...process.env, ...env }, stdio: ["ignore", "pipe", process.env.SHOW_ERRORS ? "inherit" : "ignore"] });
    child.stdout.on("data", (data) => String(data).includes(ready) && resolve(child));
    child.on("exit", (code) => reject(new Error(`${cwd} stopped (${code}). Run "npm run build" in backend and in frontend first.`)));
  });
const stop = (child) => {
  child.removeAllListeners("exit");
  child.kill();
};

/** Starts both built programs on this computer: the website on `port`, the API on `port` + 1000. */
export async function startSite(port, env, { website = true } = {}) {
  const site = `http://localhost:${port}`;
  const api = apiOf(site);
  const children = await Promise.all([
    start(folder("backend"), ["dist/server.js"], { NODE_ENV: "production", TRUST_PROXY: "1", FRONTEND_URL: site, SCHEDULE: "off", ...env, PORT: String(port + 1000) }, `${port + 1000}`),
    ...(website ? [start(folder("frontend"), ["node_modules/next/dist/bin/next", "start", "-p", String(port)], { BACKEND_URL: `${api}/api`, DEMO: "true" }, "Ready")] : []),
  ]);
  return { stop: () => children.forEach(stop) };
}
