import { testimonials } from "@/content/home";

/** Real quotes when there are any. Until then the place is kept, and says so. Never fill this with invented words. */
export function Testimonials() {
  const { title, quotes, placeholder } = testimonials;
  return (
    <section className="wrap py-section">
      <div className="quotes">
        <span aria-hidden="true" className="quote-mark font-serif">“</span>
        <h2 className="display-3">{title}</h2>
        {quotes.length ? (
          <ul className="mt-6 grid gap-y-section">
            {quotes.map((quote, i) => (
              <li key={quote.name + quote.outfit} className={i % 2 ? "lg:ml-auto" : ""}>
                <figure className="max-w-[24ch] lg:max-w-[30ch]">
                  <blockquote data-lines className="display-2 font-serif italic">{quote.words}</blockquote>
                  <figcaption data-reveal className="mt-8">{quote.name}<span className="text-muted">, {quote.outfit}</span></figcaption>
                </figure>
              </li>
            ))}
          </ul>
        ) : (
          <>
            <p data-lines className="display-2 mt-6 max-w-[22ch] font-serif italic">{placeholder}</p>
            <p className="text-muted caption mt-8">Placeholder. No reviews have been given yet.</p>
          </>
        )}
      </div>
    </section>
  );
}
