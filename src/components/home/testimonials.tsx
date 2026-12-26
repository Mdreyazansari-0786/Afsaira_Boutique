import { testimonials } from "@/content/home";

/** Holds the space for reviews. Never fill this with invented quotes. */
export function Testimonials() {
  return (
    <section className="wrap pb-20 lg:pb-40">
      <div data-reveal className="border-gold grid gap-x-10 gap-y-6 border border-dashed px-6 py-12 sm:px-12 lg:grid-cols-12 lg:py-20">
        <h2 className="display-3 lg:col-span-4">{testimonials.title}</h2>
        <div className="lg:col-span-7 lg:col-start-6">
          <p className="display-3 text-muted font-serif">{testimonials.placeholder}</p>
          <span className="placeholder-tag text-muted mt-6">Placeholder</span>
        </div>
      </div>
    </section>
  );
}
