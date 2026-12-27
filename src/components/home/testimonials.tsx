import { Badge } from "@/components/ui/badge";
import { FramedCard } from "@/components/ui/card";
import { testimonials } from "@/content/home";

/** Holds the space for reviews. Never fill this with invented quotes. */
export function Testimonials() {
  return (
    <section className="wrap pb-section">
      <FramedCard className="grid gap-x-column gap-y-6 lg:grid-cols-12">
        <h2 className="display-3 lg:col-span-4">{testimonials.title}</h2>
        <div className="lg:col-span-7 lg:col-start-6">
          <p className="display-3 text-muted font-serif">{testimonials.placeholder}</p>
          <Badge className="mt-6">Placeholder</Badge>
        </div>
      </FramedCard>
    </section>
  );
}
