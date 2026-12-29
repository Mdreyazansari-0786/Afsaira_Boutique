// A complete set of answers to the custom stitching form, as the browser sends them.
import { randomInt, randomUUID } from "node:crypto";

export const inDays = (days) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date(Date.now() + days * 864e5));
const pad = (n) => String(n).padStart(2, "0");

/** Nearly round the clock, every day, so that tests seldom meet. See `openForBusiness` in sample.mjs. */
export const testTimes = Array.from({ length: 24 }, (_, hour) => `${pad(hour)}:00`);
/** A day and time that hardly any other test asks for. */
export const anySlot = () => ({ date: inDays(randomInt(4, 85)), time: testTimes[randomInt(24)] });

export const formAnswers = {
  visit: "store", date: "", time: "", line1: "", line2: "", city: "", pincode: "",
  garment: "kurti", garmentOther: "ignored", wearer: "woman", design: "Round neck", idea: "",
  pictures: [], pictureConsent: false,
  name: "Test Customer", phone: "+91 98765 43210", email: "Test@Example.com", notes: "",
  guardian: false, consent: true, updates: false,
};

/** The answers of someone who asks for a visit at home. */
export const homeAnswers = { ...formAnswers, visit: "home", line1: "12 Sample Street", line2: "Near the metro", city: "Noida", pincode: "201 301" };

/** Answers without a day or a time get one of their own. */
export const bookingBody = (answers, id = randomUUID()) => {
  const free = anySlot();
  return { id, company: "", answers: { ...answers, date: answers.date || free.date, time: answers.time || free.time } };
};
