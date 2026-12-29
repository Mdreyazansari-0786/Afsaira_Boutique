// Makes dist/server.js: our own code in one file. The packages stay in node_modules.
import { build } from "esbuild";
import { rmSync } from "node:fs";

rmSync("dist", { recursive: true, force: true });
await build({ entryPoints: ["src/server.ts"], outdir: "dist", bundle: true, platform: "node", target: "node22", format: "esm", packages: "external", sourcemap: true, tsconfig: "tsconfig.json", logLevel: "info" });
