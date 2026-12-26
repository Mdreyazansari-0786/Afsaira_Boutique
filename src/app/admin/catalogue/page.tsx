import type { Metadata } from "next";
import type { FormField } from "@/components/admin/action-form";
import { ShowcaseItem } from "@/components/admin/showcase-item";
import { ShowcaseUpload } from "@/components/admin/showcase-upload";
import { AdminPage, Empty, Panel } from "@/components/admin/ui";
import { garments } from "@/content/garments";
import { requireStaff } from "@/lib/server/admin/staff";
import { formatRupees } from "@/lib/server/orders";
import { listProducts } from "@/lib/server/showcase";

export const metadata: Metadata = { title: "Catalogue" };

const collections = { women: "Women", girls: "Girls" };
const fields: FormField[] = [
  { name: "name", label: "Name", maxLength: 60 },
  { name: "price", label: "Price from", hint: "In rupees. Shown as a starting price.", optional: true, type: "money", maxLength: 12 },
  { name: "collection", label: "Collection", options: collections },
  { name: "garment", label: "Garment", options: Object.fromEntries(Object.entries(garments).map(([id, { name }]) => [id, name])) },
  { name: "text", label: "Description", hint: "One sentence: fabric, work and shape.", wide: true, maxLength: 200 },
];

export default async function CatalogueAdminPage() {
  await requireStaff("/admin/catalogue", "website");
  const items = await listProducts();
  return (
    <AdminPage title="Catalogue" lead={<p>Pieces AFSAIRA has made, shown on the collection pages. Visitors can ask for one like it. Buying ready-made pieces online is not part of the website yet.</p>}>
      <Panel title="Add a piece" className="mt-10"><ShowcaseUpload kind="products" fields={fields} /></Panel>
      <Panel title="Your pieces" className="mt-14">
        {items.length === 0 && <Empty>None yet. The collection pages show this section once a piece is on the website.</Empty>}
        <ul className="grid gap-x-7 gap-y-12 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <ShowcaseItem
              key={item.id} kind="products" id={item.id} published={item.published} picture={item.picture} title={item.name} fields={fields}
              text={[collections[item.collection], garments[item.garment]?.name, item.price !== null && `from ${formatRupees(item.price)}`].filter(Boolean).join(", ")}
              values={{ name: item.name, text: item.text, collection: item.collection, garment: item.garment, price: item.price === null ? "" : String(item.price) }}
            />
          ))}
        </ul>
      </Panel>
    </AdminPage>
  );
}
