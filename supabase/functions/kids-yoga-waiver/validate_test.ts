// deno test supabase/functions/kids-yoga-waiver
import { assertEquals } from "jsr:@std/assert@1";
import { chicagoDate, ENTRY_IDS, formBody, isFormUrl, validateWaiver } from "./validate.ts";
import { agreementText, photoOptions } from "../../../src/data/kidsYogaWaiver.js";

const base = {
  fullName: "  Test  Parent ",
  email: "parent@example.com",
  phone: "(312) 555-0100",
  children: [{ name: "Test Child", age: "5" }, { name: "Second Child", age: "3" }],
  medical: "",
  emergencyName: "Test Aunt",
  emergencyPhone: "312-555-0101",
  photos: "no",
  agreed: true,
  signature: "Test Parent",
  turnstileToken: "tok",
};

Deno.test("a complete waiver maps to every form field", () => {
  const r = validateWaiver(base);
  if (!r.ok) throw new Error(r.reason);
  const body = formBody(r.value, "2027-01-24");
  assertEquals(body.get(ENTRY_IDS.fullName), "Test Parent");
  assertEquals(body.get(ENTRY_IDS.children), "Test Child, 5; Second Child, 3");
  assertEquals(body.get(ENTRY_IDS.emergency), "Test Aunt, 312-555-0101");
  assertEquals(body.get(ENTRY_IDS.date), "2027-01-24");
  assertEquals(body.has(ENTRY_IDS.medical), false);
});

Deno.test("the page shows the same option words the form gets", () => {
  for (const photos of ["yes", "no"]) {
    const r = validateWaiver({ ...base, photos });
    if (!r.ok) throw new Error(r.reason);
    const body = formBody(r.value, "2027-01-24");
    assertEquals(body.get(ENTRY_IDS.photos), photoOptions.find((o) => o.value === photos)?.label);
    assertEquals(body.get(ENTRY_IDS.agreement), agreementText);
  }
});

Deno.test("missing or wrong answers are refused", () => {
  const reason = (over: Record<string, unknown>) => {
    const r = validateWaiver({ ...base, ...over });
    return r.ok ? "ok" : r.reason;
  };
  assertEquals(reason({ fullName: " " }), "invalid_name");
  assertEquals(reason({ email: "nope" }), "invalid_email");
  assertEquals(reason({ phone: "555" }), "invalid_phone");
  assertEquals(reason({ children: [] }), "invalid_children");
  assertEquals(reason({ children: [{ name: "Test Child", age: "" }] }), "invalid_children");
  assertEquals(reason({ children: [{ name: "Test Child", age: "34" }] }), "invalid_children");
  assertEquals(reason({ emergencyPhone: "" }), "invalid_emergency");
  assertEquals(reason({ photos: "" }), "invalid_photos");
  assertEquals(reason({ agreed: "true" }), "agreement_required");
  assertEquals(reason({ signature: "" }), "invalid_signature");
  assertEquals(reason({ turnstileToken: "" }), "captcha_missing");
});

Deno.test("answers cannot start a spreadsheet formula", () => {
  const r = validateWaiver({ ...base, medical: "=IMPORTXML(1)", phone: "+1 312 555 0100" });
  if (!r.ok) throw new Error(r.reason);
  assertEquals(r.value.medical, "'=IMPORTXML(1)");
  assertEquals(r.value.phone, "+1 312 555 0100");
});

Deno.test("signing date is the Chicago day; only Google Form addresses are allowed", () => {
  assertEquals(chicagoDate(new Date("2027-01-25T03:00:00Z")), "2027-01-24");
  assertEquals(isFormUrl("https://docs.google.com/forms/d/e/abc_-1/formResponse"), true);
  assertEquals(isFormUrl("https://example.com/forms/d/e/abc/formResponse"), false);
});
