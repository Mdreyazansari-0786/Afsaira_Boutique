import { spawn } from "node:child_process";

/** Starts the built website on this computer. Resolves when it is ready. */
export const startSite = (port, env) =>
  new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port)], { env: { ...process.env, ...env }, stdio: ["ignore", "pipe", "pipe"] });
    child.stdout.on("data", (data) => String(data).includes("Ready") && resolve(child));
    child.on("exit", (code) => reject(new Error(`Website stopped (${code}). Run npm run build first.`)));
  });
