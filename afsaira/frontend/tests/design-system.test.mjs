// Keeps the design system whole: readable colours in both themes, and no page with colours or corners of its own.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

const css = readFileSync("src/styles/tokens.css", "utf8");
const block = (start) => {
  const from = css.indexOf(start);
  assert.ok(from >= 0, `${start} is in tokens.css`);
  return Object.fromEntries([...css.slice(from, css.indexOf("\n}", from)).matchAll(/^ {2}(--[\w-]+):\s*([^;]+);/gm)].map(([, name, value]) => [name, value]));
};
const brand = block("@theme {");
const light = { ...brand, ...block(":root {") };
const dark = { ...light, ...block('[data-theme="dark"] {') };
/** A band's own colours, and the ones it takes in the Dark theme. */
const bandInDark = (name) => {
  const from = css.indexOf(`@utility ${name} {`);
  return { ...dark, ...block(`@utility ${name} {`), ...Object.fromEntries([...css.slice(from, css.indexOf("\n}", from)).matchAll(/^ {4}(--(?:page|line)):\s*(#\w+);/gm)].map(([, name, value]) => [name, value])) };
};
const themes = {
  Rose: light,
  Plum: dark,
  "wine band": { ...light, ...block("@utility on-wine {") },
  "wine band in Dark": bandInDark("on-wine"),
  "lilac band": { ...light, ...block("@utility on-lilac {") },
  "lilac band in Dark": bandInDark("on-lilac"),
  "campaign band": { ...light, ...block("@utility on-plum {") },
  "campaign band in Dark": bandInDark("on-plum"),
  "film and photograph band": { ...light, ...block("@utility on-photo {") },
};

const colour = (theme, name) => {
  let value = theme[name];
  while (value?.startsWith("var(")) value = theme[value.slice(4, -1)];
  assert.match(value ?? "", /^#[0-9a-f]{6}$/, name);
  return value;
};
const luminance = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) => {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
};

test("text and controls are readable in every theme and band", () => {
  const pairs = [["--ink", "--page", 7], ["--muted", "--page", 4.5], ["--accent", "--page", 4.5], ["--on-accent", "--accent", 4.5]];
  const formPairs = [["--ink", "--field", 7], ["--muted", "--field", 4.5], ["--problem", "--page", 4.5], ["--field-line", "--field", 3], ["--field-line", "--page", 3]];
  for (const [name, theme] of Object.entries(themes)) {
    // The first words of a page and its forms stand on folds of satin
    const onSatin = [...pairs, ...formPairs].filter(([, back]) => back === "--page").map(([front, , least]) => [front, "--satin", least]);
    for (const [front, back, least] of name.includes("band") ? pairs : [...pairs, ...formPairs, ...onSatin]) {
      const found = contrast(colour(theme, front), colour(theme, back));
      assert.ok(found >= least, `${name}: ${front} on ${back} is ${found.toFixed(2)}, needs ${least}`);
    }
  }
});

test("emails and the payment window use the same brand colours", () => {
  const palette = Object.fromEntries([...readFileSync("src/shared/palette.ts", "utf8").matchAll(/(\w+): "(#\w{6})"/g)].map(([, name, value]) => [`--color-${name}`, value]));
  assert.deepEqual(palette, Object.fromEntries(Object.entries(brand).filter(([name]) => name.startsWith("--color-"))));
});

test("pages and components bring no colours or rounded boxes of their own", () => {
  const files = readdirSync("src", { recursive: true }).map(String).filter((file) => file.endsWith(".tsx"));
  assert.ok(files.length > 60);
  for (const file of files) {
    const text = readFileSync(join("src", file), "utf8");
    assert.doesNotMatch(text, /["'[]#[0-9a-fA-F]{6}\b|rgba?\(/, `${file} has its own colour`);
    assert.doesNotMatch(text, /\brounded(-(sm|md|lg|xl|[2-9]xl))?["' ]/, `${file} has rounded corners`);
  }
});
