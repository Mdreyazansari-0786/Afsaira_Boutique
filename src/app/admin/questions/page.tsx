import type { Metadata } from "next";
import { ActionButton } from "@/components/admin/action-button";
import { AdminPage, Call, Empty, More, Rows, Views, WhatsApp } from "@/components/admin/ui";
import { may, requireStaff } from "@/lib/server/admin/staff";
import { formatDay } from "@/lib/server/orders";
import { listQuestions } from "@/lib/server/questions";

export const metadata: Metadata = { title: "Questions" };

export default async function QuestionsPage({ searchParams }: PageProps<"/admin/questions">) {
  const staff = await requireStaff("/admin/questions", "enquiries");
  const { show, after } = await searchParams;
  const done = show === "answered";
  const { rows, more } = await listQuestions(done, typeof after === "string" ? after : undefined);
  const base = done ? "/admin/questions?show=answered&" : "/admin/questions?";
  return (
    <AdminPage title="Questions" lead={<p>Sent from the contact page. Answer by email, phone or WhatsApp, then mark the question as answered.</p>}>
      <Views label="Which questions" items={[{ label: "To answer", href: "/admin/questions", on: !done }, { label: "Answered", href: "/admin/questions?show=answered", on: done }]} />
      {rows.length === 0 && <Empty>{done ? "None yet." : "Every question has been answered."}</Empty>}
      <Rows label="Questions">
        {rows.map((q) => (
          <li key={q.id} className="!block">
            <h3 className="font-serif text-xl">{q.name}</h3>
            <p className="text-muted caption">{[q.at && formatDay(q.at), q.by && `answered by ${q.by}`].filter(Boolean).join(", ")}</p>
            <p className="mt-3 max-w-[68ch] break-words whitespace-pre-line">{q.text}</p>
            <div className="mt-2 flex flex-wrap items-center gap-x-6">
              <a href={`mailto:${q.email}?subject=${encodeURIComponent("Your question to AFSAIRA")}`} className="inline-flex min-h-11 items-center"><span className="stitch-link break-all" data-on="">{q.email}</span></a>
              {q.phone && <Call phone={q.phone} />}
              {q.phone && <WhatsApp phone={q.phone} message={`Hello ${q.name.split(/\s+/)[0]}, this is AFSAIRA. Thank you for your question.`} />}
              <ActionButton action="question.done" data={{ question: q.id, done: !done }} label={done ? "Open again" : "Mark as answered"} about={`, ${q.name}`} look={done ? "quiet" : "link"} />
              {may(staff, "owner") && <ActionButton action="question.remove" data={{ question: q.id }} label="Delete" about={`, ${q.name}`} look="quiet" sure="The question is deleted for good." />}
            </div>
          </li>
        ))}
      </Rows>
      <More href={more && `${base}after=${more}`} />
    </AdminPage>
  );
}
