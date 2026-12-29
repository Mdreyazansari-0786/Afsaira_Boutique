"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox, ChoiceCard, Field, SelectField } from "@/components/ui/field";

/** The form controls, to look at and try. Nothing here is sent or kept. */
export function FormSample() {
  const [values, setValues] = useState({ name: "", pincode: "", garment: "", notes: "", fabric: "own" });
  const [agreed, setAgreed] = useState(true);
  const field = (name: keyof typeof values) => ({ name, value: values[name], onChange: (value: string) => setValues((now) => ({ ...now, [name]: value })) });
  return (
    <div className="mt-head grid max-w-3xl gap-6 sm:grid-cols-2">
      <Field {...field("name")} label="Your name" hint="As it should appear on the parcel." />
      <Field {...field("pincode")} label="PIN code" inputMode="numeric" error="Enter the six digits of your PIN code." />
      <SelectField {...field("garment")} label="Garment" options={{ kurti: "Kurti", lehenga: "Lehenga", gown: "Gown" }} />
      <Field {...field("notes")} label="Notes" optional rows={3} />
      <fieldset className="col-span-full">
        <legend className="mb-3 font-medium">Fabric</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <ChoiceCard name="fabric" value="own" label="My own fabric" text="You send or bring it to us." checked={values.fabric === "own"} onChange={() => field("fabric").onChange("own")} />
          <ChoiceCard name="fabric" value="source" label="Please find it" text="We suggest fabrics in your budget." checked={values.fabric === "source"} onChange={() => field("fabric").onChange("source")} />
        </div>
      </fieldset>
      <div className="col-span-full"><Checkbox name="agreed" checked={agreed} onChange={setAgreed}>I agree to be contacted about this.</Checkbox></div>
    </div>
  );
}

export function ReplayReveal() {
  return (
    <Button
      variant="outline" className="mt-8"
      onClick={() => {
        sessionStorage.removeItem("afsaira-intro");
        // A full page load, because the reveal starts before React does
        window.open("/", "_self");
      }}
    >
      Play the logo reveal
    </Button>
  );
}
