# Running AFSAIRA

Sign in at `/admin/login`. The menu shows only what your access opens. The first administrator is made with `npm run create-admin` ([README](../README.md#the-first-administrator)).

## What the owner changes on the website itself

No code is needed for these. Sign in and open `/admin`.

| To change | Open |
|---|---|
| Products: pictures, prices, sale prices, sizes, colours, stock, featured, new | Products |
| Gallery pictures, captions, order, and how fast the slideshow turns | Gallery |
| Campaign film, still picture, homepage words, banner, and which sections show in which order | Homepage |
| Days and times for appointments, days off, how many at once | Availability |
| Phone, WhatsApp, email, address, opening hours, Instagram, map | Settings |
| Whether the shop takes orders, cash on delivery, delivery fee, where you deliver, service areas | Settings |
| Which automatic messages go out | Settings |

Products, gallery and homepage start with sample photographs. Samples have no price and cannot be bought, and a line on the page says that they are samples. They leave the shop when the first product of your own is published. A sample that you put on sale as a trial does not take the others away.

## The shop

The shop takes orders only when all of this is true. Until then visitors can look, and the page says that nothing can be bought.

Your pieces go online under Admin > Products: add a photograph, then its price, sizes and stock, and press "Put on the website".

1. Accounts are open ([GO-LIVE.md](GO-LIVE.md), steps 1 to 6), because an order belongs to an account.
2. At least one product with a price, a size and counted stock is published under Products.
3. Razorpay is connected (step 8), or you allow cash on delivery under Settings.
4. "The shop takes orders" is ticked under Settings, after the policies are in force.

To try an order before your own pieces are photographed, open Admin > Products > "Try the shop with sample pieces". Type a price for the samples you want, choose the sizes and how many of each, and press "Put them on sale". They are then ordinary products that can be ordered, marked "Trial piece" in the list and on their page. Their pictures are stock photographs, so delete them before you invite real customers. While you build the website on your own computer, the page of each sample also has the button "Put it on sale". It prices that one piece and can open the shop for orders with cash on delivery.

How an order goes: bag → address → payment → confirmed → packed → on its way → delivered. An order paid online is confirmed only when Razorpay tells our server that the money is there. Its pieces are kept for 40 minutes; if no payment arrives they go back on sale. A cash order stays unpaid until somebody with Money access records the cash.

## Custom stitching

Until this is done the form can be viewed but not sent, and it says so.

Follow steps 1 to 5 under [GO-LIVE.md](GO-LIVE.md), then:

1. Finish and publish the Privacy Policy (see below), because customers agree to it when they send the form.
2. Fill in the store's address under Settings, and the times under Availability. A store visit cannot be confirmed without an address.
3. Run `npm run setup` in `backend`, or set `ENQUIRIES_OPEN=true` in its settings yourself, and start the backend again. Send one test booking and check that it appears in `/admin`.

How a booking goes: the customer chooses a visit to the store or a home appointment, a free day and time, the outfit and a design, and leaves name, mobile number and email. The time is held, but the appointment is **Pending** until staff confirm it. Staff can also propose another time, which counts once the customer accepts it. Statuses: Pending, Confirmed, Reschedule requested, Completed, Cancelled.

Pictures are stored privately in Cloudinary under `afsaira/enquiries`. Those whose booking is never sent are deleted after a day by the scheduled job, and whenever another picture arrives. Each visitor can send five bookings and 40 pictures an hour, and one mobile number can send six bookings a day. The same answers sent twice within a day count as one. Every new booking and order appears under Notifications, whether or not email alerts are on.

## Staff access and daily work

It uses the same accounts as customers, with its own sign-in page. Further staff are added in `/admin`, under Staff, by the email of their own confirmed account.

| Access | Opens |
|---|---|
| Requests | Stitching requests, quotations, appointments, availability, questions, customers |
| Orders | Orders, production, quality check, delivery, and what the workroom needs to make each outfit |
| Money | Payments, reports, starting an order without its advance, letting an outfit leave before its balance |
| Website | Products and stock, gallery, homepage |
| Owner | Everything, plus store and shop settings, service areas, which messages go out, staff access and the usual quotation terms |

Staff enter their password again after 12 hours, and lose access the moment an owner takes it away. Every change is listed under Staff > Recent changes, and in the history of its enquiry or order. Ask staff to use long passwords of their own; a second sign-in step is not built yet.

Every stitching request and its order stands at one step, and the overview counts how many are at each:

New enquiry → Review and quotation → More information (if needed) → Customer approval → Advance payment → Production → Quality check → Balance payment → Dispatch → On its way → Delivered

The names of the steps are in `backend/src/shared/admin/workflow.ts`. The website keeps to the order: an outfit is ready only after all four points of the quality check, and leaves only once the balance is recorded.

Good to know:

- A question to a customer appears in their account, where they answer it. An answer by phone or WhatsApp can be written down for them, and is marked so.
- A quotation can be saved as a draft. The customer sees nothing until it is sent.
- If someone pays on delivery, a person with Money access lets the outfit leave with a reason. The amount stays due under Payments.
- Only a customer can approve a quotation. Staff cannot do it for them.
- Work starts once the advance has been recorded, unless someone with Money access allows it earlier.
- Payments you record are notes of money you have really received. Online payments, and refunds made in Razorpay, appear by themselves and cannot be crossed out. A wrong entry of your own is crossed out with a reason, never deleted.
- Every payment has a numbered receipt, for the customer in their account and for staff with Money access on the order. It can be printed or saved as a PDF. It is a receipt, not a tax invoice: if you are registered for GST, ask your accountant what else you must give.
- A refund lowers what an order has paid only once Razorpay has processed it. Until then the customer reads that it is on its way, and if it fails you get an alert. If a refund does not show up, press "Look up refunds" beside the payment.
- While automatic messages are off, nothing is sent by itself. The WhatsApp links always work: they open a chat with the words ready, and you press send.
- Under Messages you see what was sent, what failed and why, and can send it again.
- Gallery and product pictures are public in Cloudinary under `afsaira/gallery` and `afsaira/products`.

## Delete a customer's information

Customers may ask for this, and the Privacy Policy promises it. The owner opens the request, or the person under Customers, and finds it under "If they ask you to delete their information". An order in progress has to be delivered or cancelled first. A finished order keeps what your accounts need. Make sure that the request really comes from that person. Copies in WhatsApp, emails and at other services have to be deleted there. [DATA-MODEL.md](DATA-MODEL.md#deleting-somebodys-information) lists exactly what goes and what stays.

## Policies are drafts

The four policies have not been reviewed by a lawyer. Text in `[[double brackets]]` is a decision AFSAIRA still has to make and shows on the site as "To confirm". To publish one, resolve every bracket, have it reviewed, then set `effectiveFrom`. This removes the draft notice and lets search engines list the page.
