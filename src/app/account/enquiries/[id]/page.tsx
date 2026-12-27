import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { PaymentsList } from "@/components/account/payments-list";
import { PayPanel } from "@/components/account/pay-panel";
import { QuestionPanel } from "@/components/account/question-panel";
import { QuotationPanel } from "@/components/account/quotation-panel";
import { UpdatesChoice } from "@/components/account/updates-choice";
import { PhotoStack } from "@/components/three-d/photo-stack";
import { StageFlow } from "@/components/three-d/stage-flow";
import { garmentPhotos } from "@/content/garment-photos";
import { fabricPhotos, occasionPhotos } from "@/content/stitching-form";
import { deliveryMethods, isStage } from "@/lib/orders/stages";
import { formatDay, formatRupees, getEnquiry, type EnquiryView, type QuotationView } from "@/lib/server/orders";
import { channels, paymentsMode } from "@/lib/server/services";
import { requireCustomer } from "@/lib/server/session";

export const metadata: Metadata = { title: "Your enquiry", robots: { index: false } };

const answers: Record<QuotationView["status"], string> = {
  sent: "Waiting for your answer",
  approved: "You approved this",
  "changes-requested": "You asked for changes",
  declined: "You declined this",
  replaced: "No longer valid",
};

/** The price, on a swing tag like the one tied to a finished garment. */
function PriceTag({ quotation, garment }: { quotation: QuotationView; garment: string }) {
  return (
    <div className="swing-tag">
      <div className="swing-tag-paper">
        <p className="font-serif text-2xl">{garment}</p>
        <table className="mt-5 w-full">
          <caption className="sr-only">Price of quotation {quotation.number}</caption>
          <tbody>
            {quotation.items.map((item, i) => (
              <tr key={i} className="border-line border-t border-dashed align-baseline">
                <th scope="row" className="py-2.5 pr-4 text-left font-normal">{item.label}</th>
                <td className="py-2.5 text-right whitespace-nowrap tabular-nums">{formatRupees(item.amount)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-accent border-t-2 align-baseline">
              <th scope="row" className="pt-4 pr-4 text-left font-medium">Total</th>
              <td className="pt-4 text-right font-serif text-3xl whitespace-nowrap">{formatRupees(quotation.total)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}

function Quotations({ enquiry, panel }: { enquiry: EnquiryView; panel: (quotation: QuotationView) => React.ReactNode }) {
  const [latest, ...earlier] = enquiry.quotations;
  if (!latest) return null;
  return (
    <section className="mt-20 lg:mt-28">
      <h2 className="display-2">Your quotation</h2>
      <div className="mt-3 grid gap-x-16 gap-y-10 lg:grid-cols-12">
        <div className="lg:order-2 lg:col-span-5 lg:-mt-16"><PriceTag quotation={latest} garment={enquiry.garment} /></div>
        <div className="lg:col-span-7">
          <p className="font-medium">{latest.open && latest.expired ? "This quotation has passed its last day" : answers[latest.status]}</p>
          {latest.message && <p className="mt-5 max-w-[56ch] whitespace-pre-line lead">{latest.message}</p>}
          <dl className="mt-7 grid max-w-xl grid-cols-[auto_1fr] gap-x-8 gap-y-2.5">
            <dt className="text-muted">Ready by about</dt><dd>{formatDay(latest.expectedBy)}</dd>
            <dt className="text-muted">Advance</dt><dd>{latest.advance ? `${formatRupees(latest.advance)} before we begin` : "None needed"}</dd>
            {latest.open && <><dt className="text-muted">Price held until</dt><dd>{formatDay(latest.validUntil)}</dd></>}
            {latest.note && <><dt className="text-muted">You wrote</dt><dd className="break-words whitespace-pre-line">{latest.note}</dd></>}
          </dl>
          {latest.open && panel(latest)}
        </div>
      </div>
      {earlier.length > 0 && (
        <details className="border-line mt-12 border-y border-dashed">
          <summary className="min-h-12 cursor-pointer py-3 font-medium">Earlier quotations ({earlier.length})</summary>
          <ul className="pb-4">
            {earlier.map((q) => (
              <li key={q.id} className="py-2">
                {formatRupees(q.total)}. {answers[q.status === "sent" ? "replaced" : q.status]}{q.answeredAt && ` on ${formatDay(q.answeredAt)}`}.
                {q.note && <span className="text-muted block break-words whitespace-pre-line">{q.note}</span>}
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

export default async function EnquiryPage({ params }: PageProps<"/account/enquiries/[id]">) {
  const { id } = await params;
  const customer = await requireCustomer(`/account/enquiries/${id}`);
  const enquiry = await getEnquiry(customer.uid, id);
  if (!enquiry) notFound();
  const { order, choices, state } = enquiry;
  const question = enquiry.questions.find((q) => q.open);
  const answered = enquiry.questions.filter((q) => q.answer);
  const paying = paymentsMode();
  const due = order?.due;
  const dueWords = due && formatRupees(due.amount);
  const photo = <T extends object>(set: T, key: string, or: keyof T) => ({ ...(set[(Object.hasOwn(set, key) ? key : or) as keyof T] as object), alt: "" });
  const photos = [photo(garmentPhotos, choices.garment, "other"), photo(fabricPhotos, choices.fabric, "consult"), photo(occasionPhotos, choices.occasion, "other")];

  return (
    <>
      <Breadcrumbs listed={false} trail={[{ label: "My Account", href: "/account" }, { label: enquiry.garment, href: `/account/enquiries/${id}` }]} className="mt-6" />
      <header className="mt-8 grid items-center gap-x-16 gap-y-12 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <h1 className="display-1 break-words">{enquiry.garment}</h1>
          <p className="text-muted mt-4">{enquiry.reference}{enquiry.sentAt && `, sent ${formatDay(enquiry.sentAt)}`}</p>
          <p className="display-3 mt-9">{state.label}</p>
          <p className="mt-2 max-w-[48ch] lead">{state.text}</p>
          {(enquiry.whatsapp || channels().whatsapp) && <UpdatesChoice enquiry={id} on={enquiry.whatsapp} />}
        </div>
        <PhotoStack photos={photos as React.ComponentProps<typeof PhotoStack>["photos"]} sizes="(min-width: 64rem) 28vw, 80vw" className="mx-auto w-full max-w-xs lg:col-span-5 lg:max-w-sm" />
      </header>

      {question && <QuestionPanel key={question.id} enquiry={id} question={question} />}

      {order && (
        <section className="mt-20 lg:mt-28">
          <h2 className="display-2">Your order</h2>
          <div className="mt-8">
            <StageFlow steps={order.steps.map((s) => ({ ...s, date: s.at && formatDay(s.at) }))} current={isStage(order.stage) ? order.stage : null} />
          </div>
          <dl className="mt-10 grid max-w-2xl grid-cols-[auto_1fr] gap-x-8 gap-y-2.5">
            {order.stage !== "delivered" && order.stage !== "cancelled" && <><dt className="text-muted">Ready by about</dt><dd>{formatDay(order.expectedBy)}</dd></>}
            <dt className="text-muted">Total</dt><dd>{formatRupees(order.total)}</dd>
            {order.paid > 0 && (
              <>
                <dt className="text-muted">Received</dt><dd>{formatRupees(order.paid)}</dd>
                {order.stage !== "cancelled" && <><dt className="text-muted">Left to pay</dt><dd>{formatRupees(order.total - order.paid)}</dd></>}
              </>
            )}
            {order.delivery && (order.stage === "dispatched" || order.stage === "delivered") && (
              <>
                <dt className="text-muted">Delivery</dt>
                <dd className="break-words">
                  {[order.delivery.courier ?? deliveryMethods[order.delivery.method], order.delivery.tracking && `tracking number ${order.delivery.tracking}`].filter(Boolean).join(", ")}
                </dd>
              </>
            )}
            {order.stage === "awaiting-advance" && (
              <><dt className="text-muted">Advance</dt><dd>{formatRupees(order.advance)}{paying === "off" && ". We contact you to arrange it."}</dd></>
            )}
            {order.owesBalance && paying === "off" && (
              <><dt className="text-muted">Next</dt><dd>We send your outfit once the rest is paid. We contact you to arrange it.</dd></>
            )}
            {order.parcel && (
              <><dt className="text-muted">Parcel</dt><dd>{order.parcel.status}. <a href={order.parcel.link} target="_blank" rel="noreferrer" className="stitch-link font-medium" data-on="">Track it with the courier<span className="sr-only"> (opens in a new tab)</span></a></dd></>
            )}
            <dt className="text-muted">Going to</dt>
            <dd className="break-words">{[order.address.name, order.address.line1, order.address.line2, order.address.city, order.address.state, order.address.pincode].filter(Boolean).join(", ")}</dd>
          </dl>
          {paying !== "off" && (
            <PayPanel
              order={id} amount={due?.amount ?? null} test={paying === "test"} checking={order.checking}
              title={due?.part === "advance" ? "Pay the advance" : "Pay what is left"} button={`Pay ${dueWords ?? ""}`}
              text={due?.part === "advance" ? `We start work once your advance of ${dueWords} has arrived.` : order.owesBalance ? `Your outfit is ready. We send it once the ${dueWords} that is left has arrived.` : `${dueWords} is left to pay. You can pay it now or when your outfit is ready.`}
            />
          )}
          <PaymentsList enquiry={id} payments={order.payments} />
        </section>
      )}

      <Quotations
        enquiry={enquiry}
        panel={(quotation) => (
          <QuotationPanel
            key={quotation.id} enquiry={id} quotation={quotation} emailVerified={customer.emailVerified}
            address={enquiry.deliverTo.line1 ? enquiry.deliverTo : (customer.address ?? enquiry.deliverTo)}
            words={{ total: formatRupees(quotation.total), advance: quotation.advance ? formatRupees(quotation.advance) : null, online: paying !== "off" }}
          />
        )}
      />

      <section className="border-line mt-20 border-t border-dashed pt-12 lg:mt-28">
        <h2 className="display-2">What you asked for</h2>
        <dl className="mt-8 grid gap-x-16 md:grid-cols-2">
          {enquiry.details.map(([label, value]) => (
            <div key={label} className="border-line grid grid-cols-[10rem_1fr] gap-4 border-b border-dashed py-3">
              <dt className="text-muted">{label}</dt>
              <dd className="min-w-0 break-words whitespace-pre-line">{value}</dd>
            </div>
          ))}
        </dl>
        {answered.length > 0 && (
          <>
            <h3 className="display-3 mt-12">What we asked</h3>
            <dl className="mt-5 grid max-w-3xl gap-5">
              {answered.map((q) => (
                <div key={q.id}>
                  <dt className="text-muted break-words whitespace-pre-line">{q.text}</dt>
                  <dd className="mt-1 break-words whitespace-pre-line">{q.answer}</dd>
                </div>
              ))}
            </dl>
          </>
        )}
        {enquiry.pictures > 0 && (
          <>
            <h3 className="display-3 mt-12">Your pictures</h3>
            <ul className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-5">
              {Array.from({ length: enquiry.pictures }, (_, i) => (
                <li key={i} data-tilt="card" className="aspect-3/4">
                  {/* Private: opened through our server, so next/image must not keep a copy */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/api/account/pictures/${id}/${i}`} alt={`Picture ${i + 1} that you sent`} loading="lazy" className="size-full object-cover" />
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </>
  );
}
