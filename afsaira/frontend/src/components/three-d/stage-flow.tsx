import Image from "next/image";
import { CheckIcon } from "@/components/ui/icons";
import { stagePhotos } from "@/content/account";
import type { OrderStage } from "@/shared/orders/stages";

type Step = { id: OrderStage; label: string; done: boolean; date?: string | null };

/**
 * An order's progress as photographs in 3D: the present stage faces you, earlier
 * ones turn away to the left and later ones wait on the right. The list below
 * says the same in words.
 */
export function StageFlow({ steps, current }: { steps: Step[]; current: OrderStage | null }) {
  const front = Math.max(0, steps.findIndex(({ id }) => id === current));
  return (
    <div>
      <div className="flow" aria-hidden="true">
        <div data-tilt="deep" className="flow-stage">
          {steps.map(({ id }, i) => {
            const o = i - front;
            return (
              <div
                key={id}
                className="flow-card"
                data-now={current === id || undefined}
                data-later={!current || o > 0 || undefined}
                style={{ "--o": o, "--d": Math.abs(o), "--ry": `${Math.sign(o) * -42}deg`, zIndex: 10 - Math.abs(o) } as React.CSSProperties}
              >
                <Image src={stagePhotos[id].image} alt="" fill sizes="(min-width: 64rem) 17rem, 45vw" className="object-cover" style={{ objectPosition: stagePhotos[id].position }} />
              </div>
            );
          })}
        </div>
      </div>
      <ol className="mt-10 grid gap-x-3 sm:auto-cols-fr sm:grid-flow-col">
        {steps.map(({ id, label, done, date }) => (
          <li
            key={id}
            aria-current={current === id ? "step" : undefined}
            className={`flex gap-3 border-t-3 py-3 sm:block sm:pr-2 ${done ? "border-accent" : "border-line text-muted"}`}
          >
            <span className="flex min-w-32 items-center sm:min-w-0 gap-1.5 font-medium">
              {label}
              {done && <CheckIcon className="size-4 shrink-0" />}
              <span className="sr-only">{done ? "(reached)" : "(not yet)"}</span>
            </span>
            {date && <span className="text-muted caption">{date}</span>}
          </li>
        ))}
      </ol>
    </div>
  );
}
