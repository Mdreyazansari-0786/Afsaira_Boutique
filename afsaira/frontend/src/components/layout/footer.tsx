import Link from "next/link";
import { Emblem } from "@/components/three-d/emblem";
import { Cloth } from "@/components/ui/cloth";
import { ContactList } from "@/components/ui/contact-list";
import { exploreNav, policyNav } from "@/config/navigation";
import { categoryPhoto } from "@/content/home";
import { shownCategories } from "@/lib/api/website";
import { site } from "@/shared/site";
import { FootShop } from "./foot-shop";
import { ThemeChoice } from "./theme-toggle";

/**
 * Low enough to leave most of the screen to the page. Light follows the mouse over
 * the silk, the letters of the name turn, and each category shows its photograph.
 * Placing and movement are in styles/components.css, under "Foot of the website".
 */
export async function Footer() {
  const categories = await shownCategories();
  const shop = [{ label: "Everything", href: "/shop", id: "new-arrivals" }, ...categories.slice(0, 9).map(({ id, name }) => ({ label: name, href: `/shop/${id}`, id }))];
  return (
    <footer data-dark data-tilt="scene" className="site-foot on-wine relative isolate overflow-hidden">
      <Cloth kind="silk" />
      <div aria-hidden="true" className="foot-light" />
      <div className="wrap foot-grid">
        <div className="foot-brand">
          <Link href="/" data-emblem aria-label={`${site.name}, homepage`} className="foot-mark">
            <Emblem width={140} />
            <span aria-hidden="true" className="foot-name font-serif">{[...site.name].map((letter, i) => <span key={i}>{letter}</span>)}</span>
          </Link>
          <p className="text-muted caption">{site.people.map((p) => `${p.role}: ${p.name}`).join("  ·  ")}</p>
        </div>
        <FootShop title="Ready to Wear" links={shop.map(({ id, ...link }) => ({ ...link, photo: categoryPhoto(id) }))} />
        <nav aria-label="Explore">
          <h2 className="text-2xl">Explore</h2>
          <ul className="foot-links foot-links-two foot-links-one">
            {exploreNav.map(({ href, label }) => <li key={href}><Link href={href} className="foot-link"><span>{label}</span></Link></li>)}
          </ul>
        </nav>
        <section>
          <h2 className="text-2xl">Contact</h2>
          <ContactList short className="mt-3" />
        </section>
      </div>
      <div className="wrap">
        <div className="foot-end border-line text-muted caption">
          <p>© {new Date().getFullYear()} {site.fullName}</p>
          <nav aria-label="Policies">
            <ul className="flex flex-wrap gap-x-6">
              {policyNav.map(({ href, label }) => <li key={href}><Link href={href} className="group inline-flex min-h-11 items-center"><span className="stitch-link">{label}</span></Link></li>)}
            </ul>
          </nav>
          <ThemeChoice />
        </div>
      </div>
    </footer>
  );
}
