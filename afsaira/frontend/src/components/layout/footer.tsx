import Link from "next/link";
import { Emblem } from "@/components/three-d/emblem";
import { Cloth } from "@/components/ui/cloth";
import { ContactList } from "@/components/ui/contact-list";
import { exploreNav, policyNav, type NavLink } from "@/config/navigation";
import { shownCategories } from "@/lib/api/website";
import { site } from "@/shared/site";
import { newsletter } from "@/content/home";
import { ThemeChoice } from "./theme-toggle";

function LinkColumn({ title, links }: { title: string; links: NavLink[] }) {
  return (
    <nav aria-label={title}>
      <h2 className="text-2xl">{title}</h2>
      <ul className="mt-4">
        {links.map((link) => (
          <li key={link.href}>
            <Link href={link.href} className="group text-muted inline-flex min-h-10 items-center">
              <span className="stitch-link">{link.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export async function Footer() {
  const categories = await shownCategories();
  return (
    <footer data-dark className="site-foot on-wine relative isolate overflow-hidden">
      <Cloth kind="silk" />
      <div className="wrap grid gap-x-column gap-y-14 pt-section pb-band md:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1fr_1.2fr_1.2fr]">
        <div>
          <div className="w-44 lg:w-52">
            <Emblem width={240} alt={site.fullName} />
          </div>
        </div>
        <LinkColumn title="Ready to Wear" links={[{ label: "Everything", href: "/shop" }, ...categories.slice(0, 9).map(({ id, name }) => ({ label: name, href: `/shop/${id}` }))]} />
        <LinkColumn title="Explore" links={exploreNav} />
        <LinkColumn title="Policies" links={policyNav} />
        <div className="space-y-10">
          <section>
            <h2 className="text-2xl">Contact</h2>
            <ContactList className="mt-5" />
          </section>
          <section>
            <h2 className="text-2xl">{newsletter.title}</h2>
            <p className="text-muted mt-3 max-w-[38ch]">{newsletter.text}</p>
          </section>
        </div>
      </div>
      <p aria-hidden="true" className="foot-name wrap font-serif">{[...site.name].map((letter, i) => <span key={i}>{letter}</span>)}</p>
      <div className="wrap border-line text-muted caption flex flex-wrap items-center justify-between gap-x-8 gap-y-2 border-t py-6">
        <p>© {new Date().getFullYear()} {site.fullName}</p>
        <p>{site.people.map((p) => `${p.role}: ${p.name}`).join("  ·  ")}</p>
        <ThemeChoice />
      </div>
    </footer>
  );
}
