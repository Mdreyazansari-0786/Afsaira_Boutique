// What search engines and browsers get from the public pages. Against the built
// website, with nothing connected. Run with: npm run test:backend
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { startSite } from "./support/site.mjs";

const PORT = 3178;
const site = `http://localhost:${PORT}`;
const categories = ["kurtis", "pants", "palazzos", "lehenga", "salwar-suits", "ethnic-wear", "festive", "bridal", "girls", "new-arrivals"];
const open = ["/", "/about", "/shop", ...categories.map((id) => `/shop/${id}`), "/gallery", "/custom-stitching", "/track-order", "/contact"];
const policies = ["/privacy", "/terms", "/shipping", "/refunds"];
const quiet = ["/login", "/register", "/forgot-password"];

let server;
before(async () => {
  server = await startSite(PORT, { ENQUIRIES_OPEN: "false", ACCOUNTS_OPEN: "false" });
});
after(() => {
  server?.removeAllListeners("exit");
  server?.kill();
});

const load = async (path) => {
  const response = await fetch(`${site}${path}`, { redirect: "manual" });
  return { status: response.status, headers: response.headers, text: await response.text() };
};
const all = (text, pattern) => [...text.matchAll(pattern)].map((m) => m[1]);
const path = (address) => new URL(address, site).pathname;

test("every public page has one heading, its own title and description, an address and a picture to share", async () => {
  const pages = await Promise.all([...open, ...policies].map(async (href) => ({ href, ...(await load(href)) })));
  const titles = new Set();
  const descriptions = new Set();
  for (const { href, status, text } of pages) {
    assert.equal(status, 200, href);
    assert.equal(all(text, /<(h1)[\s>]/g).length, 1, `${href} headings`);
    const [title] = all(text, /<title>([^<]+)<\/title>/g);
    const [description] = all(text, /<meta name="description" content="([^"]+)"/g);
    assert.ok(title?.length > 5 && title.length < 75, `${href} title: ${title}`);
    assert.ok(description?.length > 40 && description.length < 175, `${href} description: ${description}`);
    titles.add(title);
    descriptions.add(description);
    assert.equal(path(all(text, /<link rel="canonical" href="([^"]+)"/g)[0]), href, `${href} canonical`);
    const [picture] = all(text, /<meta property="og:image" content="([^"]+)"/g);
    assert.match((await load(path(picture))).headers.get("content-type"), /^image\//, `${href} picture`);
    for (const data of all(text, /<script type="application\/ld\+json">(.+?)<\/script>/gs)) {
      const facts = JSON.parse(data);
      assert.equal(facts["@context"], "https://schema.org", href);
      assert.ok(!/undefined|null|To be added/.test(data), `${href}: ${data}`);
    }
    for (const image of all(text, /<img ([^>]+)>/g)) assert.match(image, /alt="/, `${href}: ${image}`);
  }
  assert.equal(titles.size, pages.length);
  assert.equal(descriptions.size, pages.length);
});

test("the homepage says who AFSAIRA is, and only what is known", async () => {
  const { text } = await load("/");
  const [who, website] = JSON.parse(all(text, /<script type="application\/ld\+json">(.+?)<\/script>/gs)[0])["@graph"];
  // Another test may have saved the store's address, and then it is a store
  assert.equal(who["@type"], who.address ? "ClothingStore" : "Organization");
  assert.equal(who.name, "AFSAIRA Boutique & Fashion Designer");
  assert.equal(website.publisher["@id"], who["@id"]);
  assert.ok(!("aggregateRating" in who) && !("review" in who));
  assert.equal((await load(path(who.logo))).status, 200);
});

test("the sitemap lists every finished page, and no draft policy", async () => {
  const listed = all((await load("/sitemap.xml")).text, /<loc>([^<]+)<\/loc>/g).map(path);
  assert.deepEqual(listed.filter((each) => !policies.includes(each)).sort(), [...open].sort());
  for (const href of policies) {
    const draft = (await load(href)).text.includes("not in force");
    assert.equal(listed.includes(href), !draft, href);
  }
});

test("search engines stay out until launch, and always out of private pages", async () => {
  // Built without SITE_INDEXABLE=true, as every test build is
  assert.match((await load("/robots.txt")).text, /Disallow: \/\s*$/m);
  for (const href of ["/", ...quiet]) assert.match((await load(href)).text, /<meta name="robots" content="noindex/, href);
});

test("pages and answers carry the security headers", async () => {
  for (const href of ["/", "/login", "/api/track", "/nowhere"]) {
    const { headers } = await load(href);
    assert.equal(headers.get("x-content-type-options"), "nosniff", href);
    assert.equal(headers.get("x-frame-options"), "DENY", href);
    assert.equal(headers.get("cross-origin-opener-policy"), "same-origin-allow-popups", href);
    assert.match(headers.get("strict-transport-security"), /max-age=\d{8}/, href);
    assert.equal(headers.get("x-powered-by"), null, href);
  }
  const rules = (await load("/")).headers.get("content-security-policy");
  for (const rule of ["default-src 'self'", "object-src 'none'", "frame-ancestors 'none'", "base-uri 'none'"]) assert.ok(rules.includes(rule), rule);
  assert.ok(!rules.includes("unsafe-eval"));
});

test("samples say what they are, have no price and cannot be bought", async () => {
  const { status, text } = await load("/product/sample-red-lehenga");
  assert.equal(status, 200);
  assert.match(text, /sample/i);
  assert.ok(!/₹\s?\d/.test(text));
  assert.ok(!text.includes('"@type":"Offer"') && !/InStock/.test(text));
  assert.ok(!/₹\s?\d/.test((await load("/shop")).text));
  for (const [from, to] of [["/collections", "/shop"], ["/collections/girls", "/shop/girls"]]) {
    const old = await load(from);
    assert.deepEqual([old.status, path(old.headers.get("location"))], [308, to]);
  }
});

test("the campaign film has files, a poster and controls", async () => {
  const { text } = await load("/");
  assert.ok(text.includes("afsaira-hero-poster"));
  for (const file of ["/videos/afsaira-fashion-campaign.mp4", "/videos/afsaira-fashion-campaign-mobile.mp4", "/images/afsaira-hero-poster.webp"]) assert.equal((await fetch(`${site}${file}`, { method: "HEAD" })).status, 200, file);
  for (const words of ["Elegance,", "Tailored to You.", "Explore Collection", "Book Custom Stitching"]) assert.match(text, new RegExp(words, "i"));
});

test("unknown addresses, the style guide and the admin area give nothing away", async () => {
  assert.equal((await load("/nowhere")).status, 404);
  assert.equal((await load("/design-system")).status, 404);
  const admin = await load("/admin");
  assert.ok([307, 404].includes(admin.status), String(admin.status));
});
