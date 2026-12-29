import type { Metadata } from "next";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { Notice } from "@/components/ui/notice";
import dressForm from "@/assets/photos/dress-form.webp";
import embroidery from "@/assets/photos/embroidery.webp";
import fabricStack from "@/assets/photos/fabric-stack.webp";
import fabricWall from "@/assets/photos/fabric-wall.webp";
import machine from "@/assets/photos/machine.webp";
import measuring from "@/assets/photos/measuring.webp";
import parcel from "@/assets/photos/parcel.webp";
import tapeHands from "@/assets/photos/tape-hands.webp";
import { AdminPage, Fold, Panel } from "@/components/admin/ui";
import { site } from "@/shared/site";
import { customerMessages } from "@/shared/content/messages";
import { readSettings, setupStatus } from "@/lib/api/admin";
import { requireStaff } from "@/lib/api/session";
import { isIndexable } from "@/lib/page-metadata";
import { privacy, refunds, shipping, terms } from "@/content/policies";

export const metadata: Metadata = { title: "Set-up" };

type Id = Awaited<ReturnType<typeof setupStatus>>["services"][number]["id"];
const words: Record<Id, { name: string; text: string; photo: StaticImageData }> = {
  enquiries: { name: "Bookings", text: "The custom stitching form and the contact form. Uses Firebase, and Cloudinary for pictures.", photo: measuring },
  accounts: { name: "Accounts", text: "Sign-in, My Account, tracking and this admin area.", photo: fabricStack },
  payments: { name: "Online payment", text: "Customers pay the advance and the balance through Razorpay.", photo: tapeHands },
  email: { name: "Email", text: "Updates to customers and alerts to you, through Resend.", photo: embroidery },
  whatsapp: { name: "WhatsApp", text: "Updates to customers who agreed to them.", photo: dressForm },
  courier: { name: "Courier", text: "Compare and book couriers through Shiprocket.", photo: parcel },
  n8n: { name: "n8n", text: "Tells your own n8n workflows about each step.", photo: fabricWall },
  schedule: { name: "Scheduled job", text: "Tries unsent messages again and looks up missed payments and parcels.", photo: machine },
};
const details = { phone: "phone", whatsapp: "WhatsApp number", email: "email", address: "address", hours: "opening hours", instagram: "Instagram" };
const policies = [{ name: "Privacy Policy", policy: privacy }, { name: "Terms", policy: terms }, { name: "Shipping", policy: shipping }, { name: "Refunds", policy: refunds }].map(({ name, policy }) => ({
  name, href: policy.href, open: (JSON.stringify(policy).match(/\[\[/g) ?? []).length, inForce: Boolean(policy.effectiveFrom),
}));
const states = { on: "On", test: "Test mode", off: "Off" } as const;

export default async function SetupPage() {
  await requireStaff("/admin/setup", "owner");
  const [{ services, address, language }, store] = await Promise.all([setupStatus(), readSettings("store")]);
  const missing = Object.entries(details).filter(([key]) => !store[key as keyof typeof details]).map(([, name]) => name);
  return (
    <AdminPage title="Set-up" lead={<p>What is connected, and what is still to do before launch. Keys are entered in backend/.env or at the backend’s host, never here. The README explains each step.</p>}>
      <Panel title="Services" className="mt-10">
        <ul className="mt-2 grid gap-x-8 gap-y-12 sm:grid-cols-2 xl:grid-cols-4">
          {services.map(({ id, state, missing, hook, events, note }) => (
            <li key={id} className="min-w-0">
              <div data-tilt="card" className="aspect-5/4 overflow-hidden">
                <Image src={words[id].photo} alt="" fill sizes="(min-width: 80rem) 18rem, (min-width: 40rem) 45vw, 90vw" className={`object-cover ${state === "off" ? "opacity-45" : ""}`} />
              </div>
              <h3 className="mt-4 flex items-baseline justify-between gap-4">
                <span className="font-serif text-2xl">{words[id].name}</span>
                <span className={`shrink-0 font-medium ${state === "on" ? "text-accent" : state === "test" ? "text-problem" : "text-muted"}`}>{states[state]}</span>
              </h3>
              <p className="mt-1">{words[id].text}</p>
              {note && <p className="text-muted mt-2">{note}</p>}
              {state === "off" && missing.length > 0 && (
                <Fold label="Still missing"><ul className="grid gap-1 caption">{missing.map((name) => <li key={name}><code className="break-all">{name}</code></li>)}</ul></Fold>
              )}
              {hook && <Fold label="Webhook address"><code className="caption break-all">{address}{hook}</code>{events && <><p className="mt-3 caption">Tick these events:</p><ul className="caption">{events.map((name) => <li key={name}><code>{name}</code></li>)}</ul></>}</Fold>}
            </li>
          ))}
        </ul>
      </Panel>

      <div className="mt-16 grid gap-x-14 gap-y-14 xl:grid-cols-2">
        <Panel title="Before launch">
          <ul className="grid gap-3">
            <li>{missing.length ? <>Still to add under <Link href="/admin/settings" className="stitch-link font-medium" data-on="">Settings</Link>: {missing.join(", ")}.</> : "All contact details are filled in."}</li>
            {policies.map((p) => (
              <li key={p.name}>
                <Link href={p.href} className="stitch-link font-medium" data-on="">{p.name}</Link>:{" "}
                {p.open > 0 ? `${p.open} ${p.open === 1 ? "point" : "points"} still to decide` : "every point is decided"}, {p.inForce ? "in force." : "still a draft. Have a lawyer read it."}
              </li>
            ))}
            <li>{isIndexable ? "Search engines may list the website." : "Search engines are kept out until SITE_INDEXABLE is true in the frontend."}</li>
            <li>{site.url.startsWith("https://") ? `The website's address is ${site.url}.` : `The website's address is ${site.url}. Links in messages need your real https address: set NEXT_PUBLIC_SITE_URL in the frontend and FRONTEND_URL in the backend.`}</li>
          </ul>
        </Panel>
        <Panel title="WhatsApp templates">
          <p>WhatsApp sends only wording that Meta has approved. In WhatsApp Manager, create each of these: category Utility, language <code>{language}</code>, the same name and the same words.</p>
          <div className="mt-5">
            {Object.values(customerMessages).map(({ whatsapp }) => (
              <Fold key={whatsapp.name} label={whatsapp.name}>
                <Notice className="select-all">{whatsapp.words}</Notice>
              </Fold>
            ))}
          </div>
          <p className="text-muted mt-5">{site.name} must match the business name in your WhatsApp account.</p>
        </Panel>
      </div>
    </AdminPage>
  );
}
