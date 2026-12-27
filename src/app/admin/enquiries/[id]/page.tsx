import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Notice } from "@/components/ui/notice";
import { ButtonLink } from "@/components/ui/button";
import { TextLink } from "@/components/ui/text-link";
import { ActionButton } from "@/components/admin/action-button";
import { ActionForm } from "@/components/admin/action-form";
import { QuotationEditor } from "@/components/admin/quotation-editor";
import { AdminPage, Call, Facts, Fold, Measured, Panel, RecordHistory, ReferencePictures, WhatsApp, WorkflowLine } from "@/components/admin/ui";
import { PhotoStack, type StackPhoto } from "@/components/three-d/photo-stack";
import { site } from "@/config/site";
import { garmentPhotos } from "@/content/garment-photos";
import { fabricPhotos, occasionPhotos } from "@/content/stitching-form";
import { units } from "@/lib/enquiry/options";
import { todayInIndia } from "@/lib/enquiry/schema";
import { getEnquiryForStaff, usualTerms, type StaffEnquiry } from "@/lib/server/admin/enquiries";
import { may, requireStaff } from "@/lib/server/admin/staff";
import { formatDay, formatRupees } from "@/lib/server/orders";

export const metadata: Metadata = { title: "Enquiry" };

const inDays = (days: number) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date(Date.now() + days * 864e5));

const quotationStates = {
  sent: "Waiting for the customer", approved: "Approved", "changes-requested": "Changes requested", declined: "Declined", replaced: "No longer valid",
} as const;

function Quotation({ quotation: q }: { quotation: StaffEnquiry["quotations"][number] }) {
  return (
    <div className="border-line border border-dashed p-5">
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
  const { customer, status, choices, quotations, measured, toMeasure, draft, questions } = enquiry;
  const [latest, ...earlier] = quotations;
  const pick = <T extends object>(set: T, key: string, or: keyof T) => set[(Object.hasOwn(set, key) ? key : or) as keyof T] as StackPhoto;
  const photos = [pick(garmentPhotos, choices.garment, "other"), pick(fabricPhotos, choices.fabric, "consult"), pick(occasionPhotos, choices.occasion, "other")].map((p) => ({ ...p, alt: "" }));
  const firstName = customer.name.split(/\s+/)[0];
  const seeIt = enquiry.hasAccount
    ? `Sign in to see it: ${site.url}/account/enquiries/${id}`
    : `To see it, create an account at ${site.url}/register and add your enquiry with the reference ${enquiry.reference} and this mobile number.`;
  const open = status === "needs-info" ? questions.at(-1) : undefined;
  const canAsk = status === "new" || status === "in-review" || status === "changes-requested";
  const message = open
    ? `Hello ${firstName}, this is AFSAIRA. We have a question about your enquiry ${enquiry.reference}: ${open.text}`
    : status === "quoted"
      ? `Hello ${firstName}, your AFSAIRA quotation for ${enquiry.garment} (${enquiry.reference}) is ready. ${seeIt}`
      : `Hello ${firstName}, this is AFSAIRA about your enquiry ${enquiry.reference}.`;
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
            {canQuote && <ActionButton action="enquiry.status" data={{ enquiry: id, to: "closed" }} label="Close this enquiry" look="quiet" sure="The customer sees that it is closed, and any open quotation stops being valid." />}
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

          <Panel title="Measurements">
            {measured ? (
              <Measured measured={measured} />
            ) : (
              <p>{enquiry.inPerson ? `${firstName} asked to be measured in person.${enquiry.visit ? ` Appointment: ${enquiry.visit.status.toLowerCase()}.` : ""}${enquiry.hasOwnFigures ? " They also sent their own figures, which are filled in below to compare." : ""}` : `${firstName} measured at home. The figures are under "What they asked for". Check them before cutting.`}</p>
            )}
            {enquiry.earlierMeasurements.length > 0 && (
              <Fold label={`Earlier figures (${enquiry.earlierMeasurements.length})`}>
                <div className="grid gap-8">{enquiry.earlierMeasurements.map((m) => <Measured key={m.id} measured={m} />)}</div>
              </Fold>
            )}
            {!enquiry.erasedAt && <div className="mt-6">
              <Fold label={measured ? "Correct the measurements" : enquiry.inPerson ? "Enter the measurements" : "Check and save the measurements"}>
                <ActionForm
                  key={measured?.at ?? "none"} action="enquiry.measure" fixed={{ enquiry: id }} submit="Save measurements" columns="sm:grid-cols-2"
                  fields={[
                    { name: "unit", label: "Measured in", options: { ...units }, start: toMeasure.unit },
                    { name: "note", label: "Note", optional: true, start: measured?.note ?? "", maxLength: 500 },
                    ...toMeasure.fields.map((f) => ({ name: `values.${f.id}`, label: f.label, hint: f.hint, start: f.value, type: "number" as const, maxLength: 6 })),
                  ]}
                />
              </Fold>
            </div>}
          </Panel>

          <Panel title="What they asked for">
            <Facts rows={enquiry.details} />
            <ReferencePictures enquiry={id} count={enquiry.pictures} />
          </Panel>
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
          <Panel title="Staff note">
            <ActionForm action="enquiry.note" fixed={{ enquiry: id }} submit="Save note" fields={[{ name: "note", label: "Only staff see this", rows: 5, start: enquiry.note, maxLength: 2000 }]} />
          </Panel>
          <Panel title="History"><RecordHistory entries={enquiry.activity} began={enquiry.sentAt} /></Panel>
          {may(staff, "owner") && (
            <Panel title="If they ask you to delete their information">
              {enquiry.erasedAt ? (
                <p>Done on {formatDay(enquiry.erasedAt)}. The order, its payments, the name and the address stay for your accounts.</p>
              ) : !enquiry.hasOrder ? (
                <ActionButton action="privacy.erase" data={{ enquiry: id }} label="Delete this enquiry" sure="The enquiry is deleted for good, with its pictures, measurements, quotations and appointment." then="/admin/enquiries" />
              ) : enquiry.orderIsOver ? (
                <ActionButton action="privacy.erase" data={{ enquiry: id }} label="Delete pictures and measurements" sure="Pictures, measurements, design notes and questions are deleted for good. The order, its payments, the name and the address stay for your accounts." />
              ) : (
                <p>Possible once the order is delivered or cancelled. Until then you need the measurements.</p>
              )}
            </Panel>
          )}
        </div>
      </div>
    </AdminPage>
  );
}
