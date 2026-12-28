import { readSettings } from "@/lib/server/site-settings";

const digits = (value: string) => value.replace(/\D/g, "");

const ToAdd = () => <span className="placeholder-tag text-muted">To be added</span>;

/** The store's details from the admin settings. Missing ones are marked, never invented. */
export async function ContactList({ className = "" }: { className?: string }) {
  const { phone, whatsapp, email, address, hours, instagram, map } = await readSettings("store");
  const rows: [string, React.ReactNode][] = [
    ["Phone", phone && <a className="stitch-link" href={`tel:+${digits(phone)}`}>{phone}</a>],
    ["WhatsApp", whatsapp && <a className="stitch-link" href={`https://wa.me/${digits(whatsapp)}`}>{whatsapp}</a>],
    ["Email", email && <a className="stitch-link" href={`mailto:${email}`}>{email}</a>],
    ["Address", address && (map ? <a className="stitch-link" href={map}>{address}</a> : address)],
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
