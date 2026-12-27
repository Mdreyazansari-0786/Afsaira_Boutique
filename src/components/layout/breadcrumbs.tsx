import Link from "next/link";
import type { NavLink } from "@/config/navigation";
import { site } from "@/config/site";

type Props = {
  /** From the page below the homepage to this one, which comes last. */
  trail: NavLink[];
  /** Also tell search engines. Leave it off for private pages. */
  listed?: boolean;
  className?: string;
};

/** Where this page sits, with a way back up. Joined by short stitches. */
export function Breadcrumbs({ trail, listed = true, className = "" }: Props) {
  const all = [{ label: "Home", href: "/" }, ...trail];
  const data = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: all.map(({ label, href }, i) => ({ "@type": "ListItem", position: i + 1, name: label, item: `${site.url}${href}` })),
  };
  return (
    <nav aria-label="Breadcrumb" className={className}>
      <ol className="text-muted caption flex flex-wrap items-center">
        {all.map(({ label, href }, i) => (
          <li key={href} className="flex items-center">
            {i > 0 && <span aria-hidden="true" className="border-gold mx-3 w-5 border-t border-dashed" />}
            {i < all.length - 1 ? (
              <Link href={href} className="group inline-flex min-h-11 items-center"><span className="stitch-link">{label}</span></Link>
            ) : (
              <span aria-current="page" className="text-ink">{label}</span>
            )}
          </li>
        ))}
      </ol>
      {listed && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />}
    </nav>
  );
}
