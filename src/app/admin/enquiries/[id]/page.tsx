import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Notice } from "@/components/ui/notice";
import { ButtonLink } from "@/components/ui/button";
import { TextLink } from "@/components/ui/text-link";
import { ActionButton } from "@/components/admin/action-button";
import { ActionForm } from "@/components/admin/action-form";
import { QuotationEditor } from "@/components/admin/quotation-editor";
import { AdminPage, Call, Facts, Fold, Measured, Panel, RecordHistory, ReferencePictures, WhatsApp, WorkflowLine } from "@/components/admin/ui";
import { PhotoStack } from "@/components/three-d/photo-stack";
import { site } from "@/config/site";
import { photosFor } from "@/content/enquiry-photos";
import { todayInIndia } from "@/lib/enquiry/schema";
import { getEnquiryForStaff, usualTerms, type StaffEnquiry } from "@/lib/server/admin/enquiries";
import { may, requireStaff } from "@/lib/server/admin/staff";
import { formatDay, formatRupees } from "@/lib/server/orders";

export const metadata: Metadata = { title: "Stitching request" };

const inDays = (days: number) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date(Date.now() + days * 864e5));

const quotationStates = {
  sent: "Waiting for the customer", approved: "Approved", "changes-requested": "Changes requested", declined: "Declined", replaced: "No longer valid",
} as const;

function Quotation({ quotation: q }: { quotation: StaffEnquiry["quotations"][number] }) {
  return (
    <div className="border-line border p-5">
      <p className="flex flex-wrap items-baseline justify-between gap-x-6">
        <span className="font-medium">Quotation {q.number}: {q.status === "sent" && q.expired ? "Past its last day" : quotationStates[q.status]}</span>
        <span className="font-serif text-2xl">{formatRupees(q.total)}</span>
      </p>
      {q.answer && <blockquote className="note my-3 break-words whitespace-pre-line">{q.answer}</blockquote>}
      <ul className="mt-3">
        {q.items.map((item, i) => <li key={i} className="flex justify-between gap-6"><span className="min-w-0 break-words">{item.label}</span><span className="tabular-nums">{formatRupees(item.amount)}</span></li>)}
      </ul>
      {q.message && <p className="mt-3 break-words whitespace-pre-line">{q.message}</p>}
      <p className="text-muted mt-3 caption">
        {[q.advance ? `Advance ${formatRupees(q.advance)}` : "No advance", `ready by ${formatDay(q.expectedBy)}`, `price held until ${formatDay(q.validUntil)}`, q.sentBy && `sent by ${q.sentBy}`, q.answeredAt && `answered ${formatDay(q.answeredAt)}`].filter(Boolean).join(", ")}
      </p>
    </div>
  );
}

export default async function EnquiryPage({ params }: PageProps<"/admin/enquiries/[id]">) {
  const { id } = await params;
  const staff = await requireStaff(`/admin/enquiries/${id}`, "enquiries");
  const [enquiry, usual] = await Promise.all([getEnquiryForStaff(id), usualTerms()]);
  if (!enquiry) notFound();
  const { customer, status, quotations, measured, draft, questions, visit, idea } = enquiry;
  const [latest, ...earlier] = quotations;
  const photos = photosFor({ garment: enquiry.garmentType }).map((p) => ({ ...p, alt: "" }));
  const firstName = customer.name.split(/\s+/)[0];
  const seeIt = enquiry.hasAccount
    ? `Sign in to see it: ${site.url}/account/enquiries/${id}`
    : `To see it, create an account at ${site.url}/register and add your request with the reference ${enquiry.reference} and this mobile number.`;
  const open = status === "needs-info" ? questions.at(-1) : undefined;
  const canAsk = status === "new" || status === "in-review" || status === "changes-requested";
  const message = open
    ? `Hello ${firstName}, this is AFSAIRA. We have a question about your request ${enquiry.reference}: ${open.text}`
    : status === "quoted"
      ? `Hello ${firstName}, your AFSAIRA quotation for ${enquiry.garment} (${enquiry.reference}) is ready. ${seeIt}`
      : `Hello ${firstName}, this is AFSAIRA about your request ${enquiry.reference}.`;
  const canQuote = status !== "approved" && status !== "closed";
  const editor = (
    <QuotationEditor
      key={enquiry.quotationId ?? "first"} seen={draft?.at ?? null} enquiry={id} replaces={enquiry.quotationId} today={todayInIndia()} advancePercent={usual.advancePercent}
      start={draft ?? { items: latest?.items ?? [], advance: latest ? String(latest.advance) : "", expectedBy: "", validUntil: inDays(usual.validDays), message: "" }}
    />
  );

  return (
    <AdminPage
      title={`${enquiry.garment} for ${enquiry.name}`}
      lead={
        <>
          <p className="text-muted">{enquiry.reference}{enquiry.sentAt && `, sent ${formatDay(enquiry.sentAt)}`}</p>
          <p className="mt-4 text-lg font-medium">{enquiry.state.label}</p>
          <div className="mt-3 flex flex-wrap items-center gap-x-6">
            {status === "new" && <ActionButton action="enquiry.status" data={{ enquiry: id, to: "in-review" }} label="Start reviewing" look="button" />}
            {(status === "closed" || status === "declined") && <ActionButton action="enquiry.status" data={{ enquiry: id, to: "in-review" }} label="Open again" look="button" />}
            {enquiry.hasOrder && may(staff, ["orders", "money"]) && <ButtonLink href={`/admin/orders/${id}`} size="small">Go to the order</ButtonLink>}
            <WhatsApp phone={customer.phone} message={message} />
            {canQuote && <ActionButton action="enquiry.status" data={{ enquiry: id, to: "closed" }} label="Close this request" look="quiet" sure="The customer sees that it is closed, and any open quotation stops being valid." />}
          </div>
          <WorkflowLine step={enquiry.step} />
        </>
      }
      aside={<PhotoStack photos={photos} sizes="16rem" className="mr-8 w-48 max-lg:hidden" />}
    >
      <div className="mt-12 grid gap-x-14 gap-y-14 xl:grid-cols-[1.6fr_1fr]">
        <div className="grid min-w-0 content-start gap-14">
          {(canAsk || questions.length > 0) && (
            <Panel title="More information">
              {questions.length === 0 && <p>If something is missing, ask {firstName} before you work out the price.</p>}
              <ul className="grid gap-5">
                {questions.map((q) => (
                  <li key={q.id}>
                    <p className="font-medium break-words whitespace-pre-line">{q.text}</p>
                    {q.answer ? <blockquote className="note my-2 break-words whitespace-pre-line">{q.answer}</blockquote> : <p className="mt-1">{q.id === open?.id ? "No answer yet." : "Not answered."}</p>}
                    <p className="text-muted caption">Asked by {q.askedBy}{q.askedAt && `, ${formatDay(q.askedAt)}`}{q.answeredAt && `. ${q.answeredBy === "customer" ? "Answered" : `Answer written down by ${q.answeredBy}`}, ${formatDay(q.answeredAt)}`}</p>
                  </li>
                ))}
              </ul>
              {open && !enquiry.hasAccount && <Notice className="mt-5">{firstName} has no account, so they cannot read the question on the website. Send it with the WhatsApp message above.</Notice>}
              <div className="mt-5">
                {open && (
                  <>
                    <Fold label="Write down their answer">
                      <ActionForm action="enquiry.answer" fixed={{ enquiry: id, question: open.id }} submit="Save the answer" fields={[{ name: "answer", label: "What they told you", hint: "By phone or on WhatsApp. It is marked as written down by you.", rows: 3, maxLength: 1000 }]} />
                    </Fold>
                    <ActionButton action="enquiry.status" data={{ enquiry: id, to: "in-review" }} label="Go on without an answer" look="quiet" />
                  </>
                )}
                {canAsk && (
                  <Fold label={questions.length ? "Ask something else" : "Ask the customer"}>
                    <ActionForm action="enquiry.ask" fixed={{ enquiry: id }} submit="Send the question" fields={[{ name: "question", label: "Your question", hint: "The customer sees it in their account and answers it there.", rows: 3, maxLength: 1000 }]} />
                  </Fold>
                )}
              </div>
            </Panel>
          )}

          <Panel title="Quotation">
            {latest && <Quotation quotation={latest} />}
            {earlier.length > 0 && <Fold label={`Earlier quotations (${earlier.length})`}><div className="grid gap-4">{earlier.map((q) => <Quotation key={q.id} quotation={q} />)}</div></Fold>}
            {!enquiry.hasAccount && canQuote && (
              <Notice className="my-6">{firstName} has no account yet, so they cannot see or approve a quotation. The WhatsApp message above tells them how once you have sent it.</Notice>
            )}
            {canQuote && draft && (
              <div className="mt-6 flex flex-wrap items-center gap-x-6">
                <p>Draft saved by {draft.by}, {formatDay(draft.at)}. The customer does not see it.</p>
                <ActionButton action="quotation.discard" data={{ enquiry: id }} label="Delete the draft" look="quiet" sure="What was typed is gone for good." />
              </div>
            )}
            {canQuote && (latest && latest.status !== "changes-requested" ? <div className="mt-6"><Fold label="Write a new quotation" open={Boolean(draft)}>{editor}</Fold></div> : <div className={latest || draft ? "mt-8" : ""}>{editor}</div>)}
          </Panel>

          <Panel title="What they asked for">
            <Facts rows={enquiry.details} />
            {idea && <p className="mt-4">They chose &ldquo;{idea.caption}&rdquo; on the website.{idea.src && <> <a href={idea.src} target="_blank" rel="noreferrer" className="stitch-link" data-on="">Open the picture<span className="sr-only"> (opens in a new tab)</span></a></>}</p>}
            <ReferencePictures enquiry={id} count={enquiry.pictures} />
          </Panel>
          {measured && (
            <Panel title="Measurements kept from before">
              <p className="text-muted mb-5">Written down before online measurements ended. They are only shown here.</p>
              <Measured measured={measured} />
            </Panel>
          )}
        </div>

        <div className="grid min-w-0 content-start gap-14">
          <Panel title="Customer">
            <Facts rows={[["Name", customer.name], ["Mobile", <Call key="call" phone={customer.phone} />], ["Email", customer.email], ["Account", enquiry.hasAccount ? "Yes" : "Not yet"], ["WhatsApp updates", enquiry.whatsapp ? "Yes, they agreed" : "No"]]} />
            {enquiry.alsoOpen.length > 0 && (
              <div className="mt-6">
                <p className="font-medium">Also open from this number</p>
                <ul>
                  {enquiry.alsoOpen.map((e) => (
                    <li key={e.id}><TextLink href={`/admin/enquiries/${e.id}`}>{e.reference}, {e.garment.toLowerCase()}</TextLink></li>
                  ))}
                </ul>
              </div>
            )}
            {enquiry.whatsapp && <ActionButton action="enquiry.no-whatsapp" data={{ enquiry: id }} label="Stop WhatsApp updates" look="quiet" sure="Only the customer can switch them on again, in their account." />}
          </Panel>
          <Panel title="Appointment">
            {visit ? (
              <>
                <Facts rows={[["Where", visit.kind], ["Status", visit.label], ["Time", visit.confirmed ? `${formatDay(visit.confirmed.date)}, ${visit.confirmed.time}` : `Asked for ${formatDay(visit.asked.date)}, ${visit.asked.time}`], ["Address", visit.confirmed?.place ?? visit.where]]} />
                <TextLink href="/admin/appointments" className="mt-4">Open the appointments</TextLink>
              </>
            ) : <p className="text-muted">None was asked for.</p>}
          </Panel>
          <Panel title="Staff note">
            <ActionForm action="enquiry.note" fixed={{ enquiry: id }} submit="Save note" fields={[{ name: "note", label: "Only staff see this", rows: 5, start: enquiry.note, maxLength: 2000 }]} />
          </Panel>
          <Panel title="History"><RecordHistory entries={enquiry.activity} began={enquiry.sentAt} /></Panel>
          {may(staff, "owner") && (
            <Panel title="If they ask you to delete their information">
              {enquiry.erasedAt ? (
                <p>Done on {formatDay(enquiry.erasedAt)}. The order, its payments, the name and the address stay for your accounts.</p>
              ) : !enquiry.hasOrder ? (
                <ActionButton action="privacy.erase" data={{ enquiry: id }} label="Delete this request" sure="The request is deleted for good, with its pictures, quotations and appointment." then="/admin/enquiries" />
              ) : enquiry.orderIsOver ? (
                <ActionButton action="privacy.erase" data={{ enquiry: id }} label="Delete pictures and design notes" sure="Pictures, design notes, questions and any measurements kept from before are deleted for good. The order, its payments, the name and the address stay for your accounts." />
              ) : (
                <p>Possible once the order is delivered or cancelled. Until then you need the design.</p>
              )}
            </Panel>
          )}
        </div>
      </div>
    </AdminPage>
  );
}
