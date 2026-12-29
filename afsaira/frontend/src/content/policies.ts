/**
 * DRAFT policies. They describe how AFSAIRA intends to work and have not been
 * reviewed by a lawyer. Text in [[double brackets]] is a decision or detail
 * the business still has to supply; the site shows it as "To confirm".
 *
 * To publish a policy: resolve every [[...]], have it reviewed, then set
 * `effectiveFrom`. That removes the draft notice and lets search engines in.
 */
import fabricStack from "@/assets/photos/fabric-stack.webp";
import parcel from "@/assets/photos/parcel.webp";
import silkPaisley from "@/assets/photos/silk-paisley.webp";
import tapeHands from "@/assets/photos/tape-hands.webp";
import type { StackPhoto } from "@/components/three-d/photo-stack";

export type PolicySection = { title: string; text?: string[]; list?: string[]; after?: string[] };

export type Policy = {
  title: string;
  /** Where the page lives. */
  href: string;
  photo: StackPhoto;
  description: string;
  /** e.g. "1 March 2027". While null, the page is marked as a draft. */
  effectiveFrom: string | null;
  sections: PolicySection[];
};

const complaints: PolicySection = {
  title: "Complaints",
  text: [
    "Our grievance officer is [[name and role]]. Write to [[email]] or call [[phone number]].",
    "We confirm that we have received your complaint within 48 hours and resolve it within one month.",
  ],
};

export const privacy: Policy = {
  title: "Privacy Policy",
  href: "/privacy",
  photo: { image: silkPaisley },
  description: "What personal information AFSAIRA collects, why, and the choices you have.",
  effectiveFrom: null,
  sections: [
    {
      title: "Who we are",
      text: [
        "AFSAIRA Boutique & Fashion Designer is run by [[registered business name]], [[full business address]]. In this policy, \"we\" means that business.",
        "This policy will apply from the day online booking opens. Until then the booking form can be viewed, but nothing entered in it is sent to us, and accounts cannot be created.",
      ],
    },
    {
      title: "What we collect, and why",
      list: [
        "Your name, mobile number and email, to reply to you and keep you informed about your order.",
        "Your delivery address, to send your order. If you ask for a home appointment: the address where we should meet you.",
        "If you create an account: your name, email and, if you add them, your mobile number and address, to show you your appointments, quotations and orders. Your password is checked by Google Firebase. We never see it.",
        "The garment and design you ask for, to price and stitch your outfit. We never ask for body measurements on this website. What we need for the fitting is noted down at your appointment.",
        "Pictures and notes you add, to understand the design you want. A picture is uploaded when you add it, after you agree. If you remove it before sending, we delete it. If you never send the booking, we delete it after about a day.",
        "Scrambled codes made from your internet address, your mobile number and your answers, for up to two days, to stop automated misuse of the form and to notice a booking that was sent twice.",
        "Order and payment records, to run your order and keep the accounts the law requires.",
      ],
      after: [
        "Card and UPI details are handled by our payment provider, Razorpay. We never see or store your full card number.",
      ],
    },
    {
      title: "Your consent",
      text: [
        "We ask for your consent with a clear action from you, before you upload a picture and before you send a booking, a question or an order. Boxes are never ticked for you.",
        "You can withdraw consent at any time by writing to [[email]]. We then stop using the information, unless the law requires us to keep it. An order in progress may have to stop if we can no longer use your details.",
      ],
    },
    {
      title: "Girls under 18",
      text: [
        "Only a parent or guardian may book stitching for a child. We ask that person to confirm this and to give consent: [[how we will verify the parent or guardian]].",
        "Please do not send photographs of a child. We do not need them. We do not track children or show them advertising.",
      ],
    },
    {
      title: "Who else sees it",
      text: ["We do not sell personal information. We share only what each of these needs to do its job:"],
      list: [
        "Delivery companies: your name, phone number and address.",
        "Our payment provider: what is needed to take or refund a payment.",
        "Google Firebase, which runs sign-in and keeps our bookings and orders, and Cloudinary, which keeps your pictures privately: [[storage locations]].",
        "The company that hosts our website: [[hosting company]].",
        "Resend, which carries our emails, and WhatsApp, which belongs to Meta, if you have asked for updates there.",
        "Shiprocket and the courier it books, which get your name, address, email and mobile number to deliver your parcel.",
        "Authorities, where the law requires it.",
      ],
    },
    {
      title: "How long we keep it",
      list: [
        "Bookings and questions that do not become orders: [[period]].",
        "Fitting notes and design pictures: [[period]] after your last order, or until you ask us to delete them.",
        "Order and payment records: as long as tax law requires.",
      ],
    },
    {
      title: "How we protect it",
      text: [
        "Only staff who need your information for their work can open it. If a breach affects your information, we will tell you and the Data Protection Board of India without delay, explain what happened and say what you can do.",
      ],
    },
    {
      title: "Your rights",
      text: ["You can ask us to:"],
      list: [
        "show you the information we hold about you",
        "correct or complete it",
        "delete it, where the law does not require us to keep it",
        "record someone who may act for you if you die or cannot act yourself",
      ],
      after: [
        "Write to [[email]]. We reply within [[number of days, 90 at most]]. If you are not satisfied, you can complain to the Data Protection Board of India.",
      ],
    },
    {
      title: "What this website stores on your device",
      text: [
        "Your browser remembers whether you chose the light or dark theme, and whether you have already seen the logo animation. While you fill in the custom stitching form, your answers and tiny copies of your pictures are kept in that browser tab so that a reload does not lose them. They are removed when you send the form or close the tab. Your answers are not sent to us until you press Send. Pictures are uploaded when you add them. When you agree to upload pictures, a cookie lasting two days makes sure that only your browser can use or remove them. If you sign in, a cookie keeps you signed in for up to seven days, or until you sign out. We do not use advertising cookies.",
      ],
    },
    complaints,
  ],
};

export const terms: Policy = {
  title: "Terms and Conditions",
  href: "/terms",
  photo: { image: tapeHands },
  description: "How buying from the shop and having an outfit stitched work at AFSAIRA.",
  effectiveFrom: null,
  sections: [
    {
      title: "Who you are dealing with",
      text: [
        "Orders are made with [[registered business name]], [[full business address]], GSTIN [[number, if registered]].",
      ],
    },
    {
      title: "Buying from the shop",
      list: [
        "Your order counts once your payment has arrived or, where we offer it, once you have chosen cash on delivery.",
        "Pieces are kept for you for a short time while you pay. If the payment does not arrive, the order ends and they go back on sale.",
        "The price you pay is the one shown at checkout, including taxes and any delivery fee.",
      ],
    },
    {
      title: "From appointment to stitching order",
      list: [
        "A booking is a request. It is not an order, and it costs nothing. Your appointment counts once we have confirmed it.",
        "We meet, talk about your design and send a quotation with the design, the price, any advance payment and the expected date.",
        "It becomes an order when you approve the quotation and pay the advance, if there is one.",
        "Work starts after that.",
      ],
    },
    {
      title: "Prices and payment",
      text: [
        "The quotation shows the full price, including taxes and any delivery charge. It is valid for [[number of days]].",
        "The balance is due [[before dispatch]].",
      ],
    },
    {
      title: "Your size",
      text: [
        "For custom stitching we note your size at the appointment, and its accuracy is our responsibility. For pieces from the shop, choose from the sizes shown.",
      ],
    },
    {
      title: "Fittings and alterations",
      text: [
        "If the outfit does not fit as agreed, we alter it free of charge when you tell us within [[number of days]]. Other changes are charged: [[alteration charges]].",
      ],
    },
    {
      title: "Fabric you give us",
      text: [
        "Tell us about anything unusual, such as shrinkage or old marks. We check the fabric when we receive it and contact you before cutting if we see a problem.",
        "If we damage your fabric through our own mistake, we will [[replace it or pay its value]].",
      ],
    },
    {
      title: "Changes after approval",
      text: ["Ask as early as you can. If a change affects the price or the date, we send a new quotation for you to approve first."],
    },
    {
      title: "Pictures and designs",
      text: [
        "Send only pictures you are allowed to share. We use them as inspiration, and may decline to copy another designer's work.",
        "We show photographs of your finished outfit only if you agree.",
      ],
    },
    {
      title: "Colours and handwork",
      text: ["Screens show colours differently, and handmade embroidery varies slightly from piece to piece. Ask for a fabric sample if the exact shade matters."],
    },
    {
      title: "The law that applies",
      text: ["Indian law applies, and the courts of [[city]] can hear disputes. Nothing here takes away your rights as a consumer."],
    },
    complaints,
  ],
};

export const shipping: Policy = {
  title: "Shipping Policy",
  href: "/shipping",
  photo: { image: parcel },
  description: "Where AFSAIRA delivers, how long it takes and what to do if something goes wrong.",
  effectiveFrom: null,
  sections: [
    {
      title: "Where we deliver",
      text: ["We are starting with Delhi NCR: [[list of cities or PIN codes]]. We plan to deliver across India later. We do not deliver abroad."],
    },
    {
      title: "How long it takes",
      text: [
        "Each quotation gives an expected date for your outfit, counted from the day you approve it and we have your fabric and your size.",
        "Once dispatched, delivery usually takes [[number of days]] in Delhi NCR.",
      ],
    },
    {
      title: "What it costs",
      text: ["Delivery in Delhi NCR costs [[amount, or free above an amount]]. The quotation always shows the charge before you approve it."],
    },
    {
      title: "Sending us your fabric",
      text: ["You can [[drop it off, have it collected, or send it by courier]]. Please keep the receipt until we confirm that it has arrived."],
    },
    {
      title: "If we are late",
      text: ["We tell you as soon as we know, with a new date. If the outfit can no longer arrive in time for the occasion you told us about, you can cancel: [[refund in this case]]."],
    },
    {
      title: "When it arrives",
      text: ["Please check the parcel. If it is damaged, or the wrong item, send us photographs within [[number of days]] and we will put it right at our cost."],
    },
    {
      title: "Missed deliveries and wrong addresses",
      text: ["Our courier tries [[number]] times. If a parcel comes back because the address was wrong or nobody was available, we may ask you to pay for sending it again."],
    },
    complaints,
  ],
};

export const refunds: Policy = {
  title: "Cancellation and Refund Policy",
  href: "/refunds",
  photo: { image: fabricStack },
  description: "When you can cancel an order, and how refunds work at AFSAIRA.",
  effectiveFrom: null,
  sections: [
    {
      title: "Pieces from the shop",
      text: ["Before you pay, you can cancel an order yourself in your account. After that, tell us within [[number of days]]: [[returns and exchanges for ready-made pieces, and who pays for sending them back]]."],
    },
    {
      title: "Custom stitching, before you approve a quotation",
      text: ["There is nothing to cancel. You can walk away at any time, at no cost."],
    },
    {
      title: "After approval, before we cut",
      text: ["You can cancel. We refund what you have paid, less [[any cost already paid for your order, such as fabric bought for it]]."],
    },
    {
      title: "After we cut",
      text: ["The outfit is being made for you alone and cannot be sold to anyone else. If you cancel at this stage, [[what is refunded and what is not]]."],
    },
    {
      title: "If we cancel",
      text: ["We refund everything you have paid and return your fabric. We do not charge you a cancellation fee that we would not also pay you if we cancelled."],
    },
    {
      title: "If something is wrong",
      text: [
        "Tell us within [[number of days]] of delivery, with photographs. If the fault is ours, we alter the outfit, make it again or refund you.",
        "Because custom outfits are made for one person, we cannot take them back for a change of mind.",
      ],
    },
    {
      title: "How refunds are paid",
      text: ["We refund to the method you paid with, within [[number of days]] of agreeing the refund. Your bank may take a little longer to show it."],
    },
    {
      title: "Your fabric",
      text: ["If an order is cancelled before cutting, we return your fabric. After cutting, we return the pieces and anything left over if you want them."],
    },
    complaints,
  ],
};
