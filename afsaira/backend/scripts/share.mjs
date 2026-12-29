// Gives the website what it shares with this server:
//   1. src/shared, copied as it is: the rules for forms, the statuses, the words
//   2. the types of every answer, written out in full from src/contract.ts
// Change things here in the backend, then run "npm run share". The website never
// imports anything from this folder, so both can be installed and hosted apart.
//   npm run share            writes the files
//   npm run share -- --check only says whether they are up to date
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const here = fileURLToPath(new URL("..", import.meta.url));
const website = join(here, "../frontend/src");
const note = "// Made by `npm run share` in the backend. Change it there: src/";

const wanted = new Map();
for (const file of readdirSync(join(here, "src/shared"), { recursive: true }).map(String).filter((name) => name.endsWith(".ts"))) {
  const path = file.replaceAll("\\", "/");
  wanted.set(join(website, "shared", path), `${note}shared/${path}\n${readFileSync(join(here, "src/shared", file), "utf8").replaceAll("\r\n", "\n")}`);
}

const config = ts.parseJsonConfigFileContent(ts.readConfigFile(join(here, "tsconfig.json"), ts.sys.readFile).config, ts.sys, here);
const program = ts.createProgram([join(here, "src/contract.ts")], config.options);
const checker = program.getTypeChecker();
const source = program.getSourceFile(join(here, "src/contract.ts"));

const has = (type, flag) => Boolean(type.flags & flag);
const { TypeFlags: Flag } = ts;
/** Writes a type out down to its last field. Anything that JSON cannot carry stops the script. */
function print(type, path, depth = 0) {
  if (depth > 14) throw new Error(`${path} goes round in circles.`);
  if (has(type, Flag.Any | Flag.Unknown | Flag.BigIntLike | Flag.ESSymbolLike)) throw new Error(`${path} has no clear type.`);
  if (has(type, Flag.Undefined)) return "undefined";
  if (has(type, Flag.Null)) return "null";
  if (type.isUnion()) {
    const parts = type.types.map((one) => print(one, path, depth + 1)).filter((one) => one !== "undefined");
    const both = parts.includes("true") && parts.includes("false");
    return [...new Set(both ? ["boolean", ...parts.filter((one) => one !== "true" && one !== "false")] : parts)].map((one) => (one.includes("=>") ? `(${one})` : one)).sort().join(" | ");
  }
  if (type.isStringLiteral()) return JSON.stringify(type.value);
  if (type.isNumberLiteral()) return String(type.value);
  if (has(type, Flag.BooleanLiteral)) return checker.typeToString(type);
  if (has(type, Flag.String | Flag.TemplateLiteral)) return "string";
  if (has(type, Flag.Number)) return "number";
  if (has(type, Flag.Boolean)) return "boolean";
  if (checker.isTupleType(type)) {
    const { elementFlags } = type.target;
    return `[${checker.getTypeArguments(type).map((one, i) => (elementFlags[i] & ts.ElementFlags.Rest ? `...(${print(one, `${path}[]`, depth + 1)})[]` : print(one, `${path}[${i}]`, depth + 1))).join(", ")}]`;
  }
  if (checker.isArrayType(type)) return `(${print(checker.getTypeArguments(type)[0], `${path}[]`, depth + 1)})[]`;
  if (type.getCallSignatures().length || type.symbol?.name === "Date" || type.symbol?.name === "Timestamp" || type.symbol?.name === "Map" || type.symbol?.name === "Set") throw new Error(`${path} cannot be sent as JSON.`);
  const index = checker.getIndexInfoOfType(type, ts.IndexKind.String);
  const fields = checker.getPropertiesOfType(type).map((field) => {
    const own = checker.getTypeOfSymbolAtLocation(field, source);
    const optional = Boolean(field.flags & ts.SymbolFlags.Optional);
    return `${/^[A-Za-z_]\w*$/.test(field.name) ? field.name : JSON.stringify(field.name)}${optional ? "?" : ""}: ${print(own, `${path}.${field.name}`, depth + 1)}`;
  });
  if (index) fields.push(`[key: string]: ${print(index.type, `${path}[key]`, depth + 1)}`);
  return `{ ${fields.join("; ")} }`;
}
const types = [];
source.forEachChild((node) => {
  if (ts.isTypeAliasDeclaration(node) && node.modifiers?.some((one) => one.kind === ts.SyntaxKind.ExportKeyword)) types.push(`export type ${node.name.text} = ${print(checker.getTypeAtLocation(node.name), node.name.text)};`);
});
wanted.set(join(website, "lib/api/contract.ts"), `${note}contract.ts\n\n${types.join("\n")}\n`);

const read = (path) => {
  try {
    return readFileSync(path, "utf8").replaceAll("\r\n", "\n");
  } catch {
    return null;
  }
};
const old = [...wanted].filter(([path, text]) => read(path) !== text).map(([path]) => relative(website, path));
let extra = [];
try {
  extra = readdirSync(join(website, "shared"), { recursive: true }).map(String).filter((name) => name.endsWith(".ts") && !wanted.has(join(website, "shared", name)));
} catch {
  // The website has no copy yet
}
if (process.argv.includes("--check")) {
  if (old.length || extra.length) {
    console.error(`Not up to date in the website: ${[...old, ...extra].join(", ")}. Run "npm run share" in the backend.`);
    process.exit(1);
  }
  console.log("The website has the newest shared files.");
} else {
  for (const [path, text] of wanted) {
    if (read(path) === text) continue;
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, text);
  }
  for (const name of extra) rmSync(join(website, "shared", name));
  console.log(`${wanted.size} files shared, ${old.length} changed${extra.length ? `, ${extra.length} removed` : ""}.`);
}
