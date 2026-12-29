import { MinusIcon, PlusIcon } from "@/components/ui/icons";

type Props = { value: number; most: number; label: string; onChange: (value: number) => void };

/** One less, one more. */
export function Stepper({ value, most, label, onChange }: Props) {
  return (
    <div role="group" aria-label={label} className="stepper">
      <button type="button" aria-label="One less" disabled={value <= 1} onClick={() => onChange(value - 1)}><MinusIcon className="size-4" /></button>
      <output aria-live="polite" className="tabular-nums">{value}</output>
      <button type="button" aria-label="One more" disabled={value >= most} onClick={() => onChange(value + 1)}><PlusIcon className="size-4" /></button>
    </div>
  );
}
