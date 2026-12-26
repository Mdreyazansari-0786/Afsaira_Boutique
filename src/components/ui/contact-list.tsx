import { site } from "@/config/site";

const digits = (value: string) => value.replace(/\D/g, "");

const ToAdd = () => <span className="placeholder-tag text-muted">To be added</span>;

/** Contact details from config/site.ts. Missing ones are marked, never invented. */
export function ContactList({ className = "" }: { className?: string }) {
  const { phone, whatsapp, email, address, hours } = site.contact as Record<
    keyof typeof site.contact,
    string | null
  >;

  const instagram = site.social.instagram as string | null;

  const rows: [string, React.ReactNode][] = [
    ["Phone", phone && <a className="stitch-link" href={`tel:+${digits(phone)}`}>{phone}</a>],
    ["WhatsApp", whatsapp && <a className="stitch-link" href={`https://wa.me/${digits(whatsapp)}`}>{whatsapp}</a>],
    ["Email", email && <a className="stitch-link" href={`mailto:${email}`}>{email}</a>],
    ["Address", address],
    ["Hours", hours],
    ["Instagram", instagram && <a className="stitch-link" data-on="" href={instagram}>AFSAIRA on Instagram</a>],
  ];

  return (
    <dl className={`grid grid-cols-[auto_1fr] items-baseline gap-x-6 gap-y-3 ${className}`}>
      {rows.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-muted">{label}</dt>
          <dd>{value || <ToAdd />}</dd>
        </div>
      ))}
    </dl>
  );
}
