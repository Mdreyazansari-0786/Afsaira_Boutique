import type { Metadata } from "next";
import { ActionButton } from "@/components/admin/action-button";
import { StaffForm } from "@/components/admin/staff-form";
import { AdminPage, Empty, Fold, History, More, Panel } from "@/components/admin/ui";
import { areas } from "@/lib/admin/areas";
import { listActivity } from "@/lib/server/activity";
import { listStaff, requireStaff } from "@/lib/server/admin/staff";

export const metadata: Metadata = { title: "Staff" };

export default async function StaffPage({ searchParams }: PageProps<"/admin/staff">) {
  const me = await requireStaff("/admin/staff", "owner");
  const { after } = await searchParams;
  const [people, { entries: activity, more }] = await Promise.all([listStaff(), listActivity(typeof after === "string" ? after : undefined)]);
  return (
    <AdminPage title="Staff" lead={<p>Who may open this admin area, and which parts. Taking access away works at once.</p>}>
      <Panel title="People" className="mt-10">
        <ul className="admin-rows">
          {people.map((p) => (
            <li key={p.uid} className="!block">
              <div className="grid gap-x-10 gap-y-2 lg:grid-cols-[1fr_1.3fr]">
                <div>
                  <h3 className="font-serif text-xl break-words">{p.name}{p.uid === me.uid && " (you)"}</h3>
                  <p className="text-muted break-words">{p.email}</p>
                  <p>{p.role === "owner" ? "Owner: everything" : p.areas.map((a) => areas[a].label).join(", ")}</p>
                </div>
                {p.uid !== me.uid && (
                  <div>
                    <Fold label="Change access"><StaffForm key={p.role + p.areas.join()} email={p.email} role={p.role} areas={p.areas} /></Fold>
                    <ActionButton action="staff.remove" data={{ uid: p.uid }} label="Take away access" about={`from ${p.name}`} look="quiet" sure={`${p.name} can no longer open the admin area. Their customer account stays.`} />
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      </Panel>
      <Panel title="Add someone" className="mt-14">
        <p className="mb-6 max-w-[60ch]">Ask them to create an account on the website first, and to open the link in the confirmation email.</p>
        <StaffForm />
      </Panel>
      <Panel title="Recent changes" className="mt-14" id="changes">
        {activity.length === 0 && <Empty>No changes yet.</Empty>}
        <History entries={activity} links />
        <More href={more && `/admin/staff?after=${more}#changes`} />
      </Panel>
    </AdminPage>
  );
}
