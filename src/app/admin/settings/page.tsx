import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm } from "@/components/admin/action-form";
import { AreasForm, NotificationsForm, ShopForm } from "@/components/admin/settings-forms";
import { AdminPage, Panel } from "@/components/admin/ui";
import { customerMessages, messageNames, staffMessages, type MessageEvent } from "@/content/messages";
import { requireStaff } from "@/lib/server/admin/staff";
import { paymentsMode } from "@/lib/server/services";
import { readSettings } from "@/lib/server/site-settings";

export const metadata: Metadata = { title: "Store and shop" };

const listed = (events: object) => (Object.keys(events) as MessageEvent[]).map((id) => ({ id, name: messageNames[id].replace("Alert: ", "") })).map(({ id, name }) => ({ id, name: name.charAt(0).toUpperCase() + name.slice(1) }));

export default async function SettingsPage() {
  await requireStaff("/admin/settings", "owner");
  const [store, { saved: _shop, ...shop }, { areas }, { off }] = await Promise.all([readSettings("store"), readSettings("shop"), readSettings("areas"), readSettings("notifications")]);
  const value = (text: string | null) => text ?? "";
  return (
    <AdminPage title="Store and shop" lead={<p>Your details, how the shop works and which messages go out. Staff access is under <Link href="/admin/staff" className="stitch-link" data-on="">Staff</Link>, and connections to other services are under <Link href="/admin/setup" className="stitch-link" data-on="">Set-up</Link>.</p>}>
      <Panel title="Store details" className="mt-10">
        <p className="text-muted mb-6 max-w-[62ch]">Shown at the foot of every page, on the contact page and in the booking form. A store visit can be confirmed only once the address is here.</p>
        <ActionForm
          action="settings.store" submit="Save the details"
          fields={[
            { name: "phone", label: "Phone", hint: "With +91", optional: true, type: "tel", start: value(store.phone), maxLength: 20 },
            { name: "whatsapp", label: "WhatsApp", hint: "With +91", optional: true, type: "tel", start: value(store.whatsapp), maxLength: 20 },
            { name: "email", label: "Email", optional: true, type: "email", start: value(store.email), maxLength: 120 },
            { name: "hours", label: "Opening hours", optional: true, start: value(store.hours), maxLength: 200 },
            { name: "address", label: "Address", optional: true, start: value(store.address), rows: 3, maxLength: 300 },
            { name: "instagram", label: "Instagram", hint: "The full link", optional: true, start: value(store.instagram), maxLength: 200 },
            { name: "map", label: "Google Maps", hint: "The link you get when you share the place", optional: true, start: value(store.map), maxLength: 400 },
          ]}
        />
      </Panel>
      <Panel title="Shop" className="mt-16"><ShopForm start={shop} onlinePay={paymentsMode() !== "off"} /></Panel>
      <Panel title="Service areas" id="areas" className="mt-16">
        <p className="text-muted mb-6 max-w-[62ch]">Where you visit customers at home. Unless you deliver to all of India, orders go only to these areas too.</p>
        <AreasForm start={areas} />
      </Panel>
      <Panel title="Messages" className="mt-16">
        <p className="text-muted mb-6 max-w-[62ch]">Untick what should not be sent. The list of messages then says that it was switched off.</p>
        <NotificationsForm off={off} groups={[{ title: "To customers", events: listed(customerMessages) }, { title: "To your team", events: listed(staffMessages) }]} />
      </Panel>
    </AdminPage>
  );
}
