import { TextLink } from "@/components/ui/text-link";
import type { Settings } from "@/shared/settings";

/** One line that staff can switch on, for an offer or an event. */
export function Banner({ on, text, label, href }: Settings["homepage"]["banner"]) {
  if (!on || !text) return null;
  return (
    <aside aria-label="Announcement" className="on-wine">
      <div className="wrap flex min-h-16 flex-wrap items-center justify-center gap-x-8 gap-y-1 py-3 text-center">
        <p className="lead">{text}</p>
        {href && label && <TextLink href={href}>{label}</TextLink>}
      </div>
    </aside>
  );
}
