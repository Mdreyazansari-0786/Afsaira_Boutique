import { ContactList } from "./contact-list";
import { Notice } from "./notice";

type Props = { label: string; className?: string; children: React.ReactNode };

/** A page or a part of it on its way. The shapes stand where the content will be. */
export function Waiting({ label, className = "", children }: Props) {
  return (
    <div role="status" className={className}>
      <span className="sr-only">{label}</span>
      <div aria-hidden="true">{children}</div>
    </div>
  );
}

/** One quiet shape with light passing over it. Give it a size. */
export const Shape = ({ className = "" }: { className?: string }) => <div className={`shape ${className}`} />;

/** Label and box, as in our forms. */
export const FieldShape = () => <div className="space-y-3"><Shape className="h-4 w-28" /><Shape className="h-13" /></div>;

/** Heading, sentence, form and photograph, as on the stitching and tracking pages. */
export function FormPageShape({ label }: { label: string }) {
  return (
    <div className="wrap min-h-svh pt-28 pb-section">
      {/* Without scripts the page behind this never appears, so say so here */}
      <noscript>
        <style>{".needs-script { display: none }"}</style>
        <Notice className="mt-12 max-w-3xl">This page needs JavaScript. You can also reach us directly.</Notice>
        <ContactList className="mt-6 max-w-md" />
      </noscript>
      <Waiting label={label} className="needs-script">
        <Shape className="mt-12 h-20 w-4/5 max-w-2xl lg:h-28" />
        <Shape className="mt-7 h-5 w-3/5 max-w-sm" />
        <div className="mt-head grid gap-x-column gap-y-14 lg:grid-cols-12">
          <div className="grid gap-7 lg:col-span-6"><FieldShape /><FieldShape /><Shape className="h-14 w-44" /></div>
          <Shape className="aspect-4/5 max-lg:hidden lg:col-span-4 lg:col-start-9" />
        </div>
      </Waiting>
    </div>
  );
}
