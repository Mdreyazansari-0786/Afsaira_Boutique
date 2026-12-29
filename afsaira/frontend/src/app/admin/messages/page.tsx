import type { Metadata } from "next";
import { ActionButton } from "@/components/admin/action-button";
import { AdminPage, Empty, More, Row, Rows, Views } from "@/components/admin/ui";
import { PhotoStack } from "@/components/three-d/photo-stack";
import { messagesPhotos } from "@/content/admin";
import { listMessages } from "@/lib/api/admin";
import { requireStaff } from "@/lib/api/session";
import { formatDay } from "@/shared/format";

export const metadata: Metadata = { title: "Sent messages" };

const states = { waiting: "Waiting", sent: "Sent", failed: "Not sent", off: "Switched off", unset: "Not sent" } as const;

export default async function MessagesPage({ searchParams }: PageProps<"/admin/messages">) {
  await requireStaff("/admin/messages", ["enquiries", "orders"]);
  const { show, after } = await searchParams;
  const failed = show === "failed";
  const { rows, more, ways: { email, whatsapp } } = await listMessages(failed, typeof after === "string" ? after : undefined);
  const base = failed ? "/admin/messages?show=failed" : "/admin/messages";
  return (
    <AdminPage
      title="Sent messages"
      lead={
        <p>
          {email || whatsapp ? `Customers hear from you by ${[email && "email", whatsapp && "WhatsApp"].filter(Boolean).join(" and ")} at each step.` : "Automatic messages are switched off, so customers hear only from you."}
          {" "}&ldquo;Sent&rdquo; means that the service accepted it. &ldquo;Switched off&rdquo; means that this message is off under Settings, and “Not sent” gives the reason. Messages are kept here for 90 days.
        </p>
      }
      aside={<PhotoStack photos={messagesPhotos} sizes="14rem" className="mr-8 w-44 max-lg:hidden" />}
    >
      <Views label="Which messages" items={[{ label: "All", href: "/admin/messages", on: !failed }, { label: "Not sent", href: "/admin/messages?show=failed", on: failed }]} />
      {rows.length === 0 && <Empty>{failed ? "Every message has been sent." : "No message has been written yet."}</Empty>}
      <Rows label="Messages">
        {rows.map((m) => (
          <Row key={m.id} href={m.href} title={m.name} meta={[m.way, m.reference, m.at && formatDay(m.at)]} state={states[m.status]}>
            {m.problem && <p className="mt-1 max-w-[60ch] caption break-words">{m.problem}</p>}
            {(m.status === "failed" || m.status === "unset") && (
              <div className="flex flex-wrap gap-x-6">
                <ActionButton action="message.retry" data={{ message: m.id }} label="Send again" about={`, ${m.name} ${m.reference ?? ""}`} />
                <ActionButton action="message.drop" data={{ message: m.id }} label="Remove from this list" about={`, ${m.name} ${m.reference ?? ""}`} look="quiet" />
              </div>
            )}
          </Row>
        ))}
      </Rows>
      <More href={more && `${base}${failed ? "&" : "?"}after=${more}`} />
    </AdminPage>
  );
}
