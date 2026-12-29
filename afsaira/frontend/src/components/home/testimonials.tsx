import { testimonials } from "@/content/home";

/** Real quotes when there are any. Until then the place is kept, and says so. Never fill this with invented words. */
export function Testimonials() {
  const { title, quotes, placeholder } = testimonials;
  if (!quotes.length) {
    return (
      <section className="on-blush">
        <div className="wrap quotes-later">
          <span aria-hidden="true" className="quote-mark">“</span>
          <h2 className="display-3">{title}</h2>
          <div>
            <p className="lead max-w-[46ch] font-serif text-2xl italic">{placeholder}</p>
            <p className="text-muted caption mt-2">Placeholder. No reviews have been given yet.</p>
          </div>
        </div>
      </section>
    );
  }
  return (
    <section className="on-blush">
      <div className="wrap py-band">
        <h2 className="display-3">{title}</h2>
        <ul className="mt-6 grid gap-x-column gap-y-12 lg:grid-cols-2">
          {quotes.map((quote) => (
            <li key={quote.name + quote.outfit}>
              <figure className="max-w-[30ch]">
                <blockquote data-lines className="display-2 font-serif italic">{quote.words}</blockquote>
                <figcaption data-reveal className="mt-6">{quote.name}<span className="text-muted">, {quote.outfit}</span></figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
