import Image from "next/image";
import Link from "next/link";
import { categories, type Category } from "@/content/home";

function CategoryCard({ item, turn }: { item: Category; turn: "left" | "right" }) {
  const wide = item.shape === "wide";
  return (
    <Link
      href={item.href}
      data-reveal
      className={`group block ${wide ? "lg:col-span-7" : "lg:col-span-5"}`}
    >
      <div data-turn={turn}>
      <div data-tilt="card" className="relative aspect-4/5 overflow-hidden sm:aspect-4/3 lg:aspect-auto lg:h-[min(46vw,42rem)]">
        {/* Taller than its frame, leaving room to drift */}
        <div data-parallax className="absolute inset-x-0 -inset-y-[7%]">
          <Image
            src={item.image}
            alt={item.alt}
            fill
            sizes={wide ? "(min-width: 64rem) 58vw, 100vw" : "(min-width: 64rem) 42vw, 100vw"}
            style={{ objectPosition: item.position }}
            className="object-cover transition-transform duration-700 ease-out hoverable:group-hover:scale-[1.035]"
          />
        </div>
      </div>
      </div>
      <h3 className="display-3 mt-5">
        <span className="stitch-link">{item.title}</span>
      </h3>
      <p className="text-muted mt-1.5">{item.text}</p>
    </Link>
  );
}

export function Collections() {
  return (
    <section id="collections" className="wrap py-20 lg:py-40">
      <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-5">
        <h2 data-lines className="display-2">{categories.title}</h2>
        <p data-reveal className="text-muted max-w-[44ch]">{categories.note}</p>
      </div>
      <div className="mt-12 grid gap-x-8 gap-y-14 lg:mt-16 lg:grid-cols-12 lg:gap-y-20">
        {categories.items.map((item, i) => (
          <CategoryCard key={item.title} item={item} turn={i % 2 ? "right" : "left"} />
        ))}
      </div>
    </section>
  );
}
