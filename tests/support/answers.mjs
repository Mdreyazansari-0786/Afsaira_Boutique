// A complete set of answers to the custom stitching form, as the browser sends them.
import { randomUUID } from "node:crypto";

export const inDays = (days) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date(Date.now() + days * 864e5));

export const formAnswers = {
  name: "Test Customer", phone: "+91 98765 43210", email: "Test@Example.com",
  garment: "kurti", garmentOther: "ignored", wearer: "woman", fabric: "own", fabricNote: "",
  occasion: "festive", occasionOther: "", fit: "regular", design: "Round neck",
  unit: "in", measurements: { bust: "36", waist: "30.5", hip: "38", shoulder: "14", sleeve: "17", topLength: "42", skirtLength: "40" }, measureNote: "", unmeasured: false,
  method: "online", appointmentDate: "", appointmentTime: "", visitAddress: "", visitCity: "", visitPincode: "", visitContact: "me", visitName: "", visitPhone: "",
  pictures: [], pictureConsent: false,
  region: "delhi-ncr", line1: "12 Sample Street", line2: "", city: "Delhi", state: "Delhi", pincode: "110001", date: inDays(20),
  budget: "5,000", instructions: "",
  guardian: false, consent: true, understood: true, updates: false,
};

/** The answers of someone who asks to be measured in person. */
export const appointmentAnswers = {
  ...formAnswers, unmeasured: true, measurements: {}, method: "appointment", appointmentDate: inDays(9), appointmentTime: "evening",
  visitAddress: "Sector 18, near the metro", visitCity: "Noida", visitPincode: "201 301",
};

export const enquiryBody = (answers, id = randomUUID()) => ({ id, company: "", answers });
