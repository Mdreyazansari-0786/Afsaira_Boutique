import { SectionHeading } from "@/components/ui/section";
import { howItWorks } from "@/content/home";

export function HowItWorks() {
  return (
    <section className="on-espresso">
      <div className="wrap grid gap-x-column gap-y-14 py-section lg:grid-cols-12">
        <SectionHeading title={howItWorks.title} className="lg:sticky lg:top-32 lg:col-span-5 lg:self-start" />
        <ol className="lg:col-span-6 lg:col-start-7">
          {howItWorks.steps.map((step, i) => (
            <li key={step.title} data-draw-area className="group/step relative pb-12 pl-14 last:pb-0 lg:pb-16 lg:pl-18">
              {/* Thread to the next step, stitched in while scrolling */}
              <svg
                aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 24 100"
                className="text-gold absolute top-6 left-0 h-[calc(100%-0.875rem)] w-6 group-last/step:hidden"
              >
                <mask id={`thread-${i}`} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="100">
                  <path d="M12 0V100" stroke="#fff" strokeWidth="24" pathLength={1} strokeDasharray="1" data-draw="long" />
                </mask>
                <path
                  d="M12 0V100" stroke="currentColor" strokeWidth="1.75" strokeDasharray="9 6"
                  vectorEffect="non-scaling-stroke" mask={`url(#thread-${i})`}
                />
              </svg>
              <span aria-hidden="true" className="border-gold absolute top-2.5 left-[5px] size-3.5 rounded-full border-[1.75px]" />
              <div data-reveal>
                <h3 className="display-3">
                  <span className="text-accent mr-3">{i + 1}</span>
                  {step.title}
                </h3>
                <p className="text-muted mt-2 max-w-[46ch]">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
