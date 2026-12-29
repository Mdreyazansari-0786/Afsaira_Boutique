// Made by `npm run share` in the backend. Change it there: src/shared/account.ts
import { mobile } from "@/shared/orders/schema";
import { z } from "@/shared/zod";

/** The sign-in and registration forms. The browser checks with these first, and the server always checks again. */

const email = z.string().trim().toLowerCase().max(120, "This email address is too long.").pipe(z.email("Enter your email address, such as name@example.com."));

export const loginShape = z.strictObject({
  email, password: z.string("Enter your password.").min(1, "Enter your password.").max(200),
  /** Set by the admin sign-in page: an account without access to the admin area is then not signed in. */
  admin: z.boolean().optional(),
});
export const emailShape = z.strictObject({ email });

export const registerShape = z
  .strictObject({
    name: z.string().trim().min(2, "Enter your full name.").max(80, "Use at most 80 characters."),
    email, phone: mobile,
    password: z.string().min(8, "Use at least 8 characters.").max(200, "Use at most 200 characters.").refine((value) => /\p{L}/u.test(value) && /[^\p{L}]/u.test(value), "Use letters together with a number or a sign."),
    confirm: z.string(),
    agreed: z.literal(true, "Please confirm this to create an account."),
  })
  .refine((value) => value.password === value.confirm, { path: ["confirm"], message: "The two passwords are not the same." });
export type Registration = z.input<typeof registerShape>;
