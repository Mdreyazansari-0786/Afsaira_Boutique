import { reasons } from "@/content/home";

export function Reasons() {
  return (
    <section className="wrap py-20 lg:py-40">
      <h2 data-lines className="display-2">{reasons.title}</h2>
      <ul className="mt-12 grid gap-x-16 sm:grid-cols-2 lg:mt-20">
        {reasons.items.map((item) => (
          <li key={item.title} data-reveal className="border-line border-t py-8 lg:py-10">
            <h3 className="display-3">{item.title}</h3>
            <p className="text-muted mt-3 max-w-[44ch]">{item.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
