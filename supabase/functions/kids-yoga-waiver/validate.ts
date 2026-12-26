// Pure helpers for kids-yoga-waiver, kept free of Deno.serve so they unit-test.

// Option strings: they must match the Google Form character for character, or
// Google rejects the whole response. src/data/kidsYogaWaiver.js shows the same.
export const PHOTO_OPTIONS = {
  yes: "Yes, LSP may take and share photos and video of my child",
  no: "No, please do not photograph or film my child",
} as const;
export const AGREEMENT_OPTION =
  "I have read and agree to the LSP Participant Waiver and Release of Liability, and I understand I am waiving certain legal rights.";

export const ENTRY_IDS = {
  fullName: "entry.1829330187",
  email: "entry.1546816561",
  phone: "entry.1295510835",
  photos: "entry.2079841264",
  children: "entry.2141439919",
  medical: "entry.1676233702",
  emergency: "entry.1440435659",
  agreement: "entry.1327574845",
  signature: "entry.1368893833",
  date: "entry.1557849337",
} as const;

export const MAX_CHILDREN = 8;

export type CleanWaiver = {
  fullName: string;
  email: string;
  phone: string;
  children: string;
  medical: string;
  emergency: string;
  photos: string;
  signature: string;
  turnstileToken: string;
};

export type ValidationResult =
  | { ok: true; value: CleanWaiver }
  | { ok: false; reason: string };

const str = (v: unknown) => (typeof v === "string" ? v : typeof v === "number" ? String(v) : "");
const oneLine = (v: unknown) => str(v).replace(/\s+/g, " ").trim();
// Answers land in a Google Sheet: a leading =, +, - or @ would be read as a
// formula, so put an apostrophe in front.
const sheetSafe = (v: string) => (/^[=+\-@]/.test(v) ? `'${v}` : v);

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
// Phone characters only, so "+1 312..." is safe to keep as typed.
const phoneOk = (v: string) =>
  v.length <= 40 && v.replace(/\D/g, "").length >= 10 && /^[+(\d][\d\s().+\-ext#]*$/i.test(v);

export function validateWaiver(input: Record<string, unknown>): ValidationResult {
  const bad = (reason: string): ValidationResult => ({ ok: false, reason });

  const fullName = oneLine(input.fullName);
  if (!fullName || fullName.length > 120) return bad("invalid_name");

  const email = str(input.email).trim();
  if (!EMAIL_RE.test(email) || email.length > 200) return bad("invalid_email");

  const phone = oneLine(input.phone);
  if (!phoneOk(phone)) return bad("invalid_phone");

  const list = Array.isArray(input.children) ? input.children : [];
  if (!list.length || list.length > MAX_CHILDREN) return bad("invalid_children");
  const children: string[] = [];
  for (const c of list) {
    const name = oneLine((c as Record<string, unknown>)?.name);
    const age = oneLine((c as Record<string, unknown>)?.age);
    if (!name || name.length > 120 || !/^\d{1,2}$/.test(age) || Number(age) > 17) {
      return bad("invalid_children");
    }
    children.push(`${name}, ${Number(age)}`);
  }

  const medical = str(input.medical).trim();
  if (medical.length > 1000) return bad("invalid_medical");

  const emergencyName = oneLine(input.emergencyName);
  const emergencyPhone = oneLine(input.emergencyPhone);
  if (!emergencyName || emergencyName.length > 120 || !phoneOk(emergencyPhone)) {
    return bad("invalid_emergency");
  }

  const photos = input.photos === "yes" || input.photos === "no" ? PHOTO_OPTIONS[input.photos] : "";
  if (!photos) return bad("invalid_photos");

  if (input.agreed !== true) return bad("agreement_required");

  const signature = oneLine(input.signature);
  if (!signature || signature.length > 120) return bad("invalid_signature");

  const turnstileToken = str(input.turnstileToken).trim();
  if (!turnstileToken || turnstileToken.length > 4096) return bad("captcha_missing");

  return {
    ok: true,
    value: {
      fullName: sheetSafe(fullName),
      email: sheetSafe(email),
      phone,
      children: sheetSafe(children.join("; ")),
      medical: sheetSafe(medical),
      emergency: sheetSafe(`${emergencyName}, ${emergencyPhone}`),
      photos,
      signature: sheetSafe(signature),
      turnstileToken,
    },
  };
}

// The date of signing is set here, in Chicago time, not taken from the page.
export function chicagoDate(now: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Chicago",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function formBody(v: CleanWaiver, date: string): URLSearchParams {
  const body = new URLSearchParams();
  body.set(ENTRY_IDS.fullName, v.fullName);
  body.set(ENTRY_IDS.email, v.email);
  body.set(ENTRY_IDS.phone, v.phone);
  body.set(ENTRY_IDS.photos, v.photos);
  body.set(ENTRY_IDS.children, v.children);
  if (v.medical) body.set(ENTRY_IDS.medical, v.medical);
  body.set(ENTRY_IDS.emergency, v.emergency);
  body.set(ENTRY_IDS.agreement, AGREEMENT_OPTION);
  body.set(ENTRY_IDS.signature, v.signature);
  body.set(ENTRY_IDS.date, date);
  return body;
}

// Only ever post to a Google Form.
export const isFormUrl = (url: unknown): url is string =>
  typeof url === "string" &&
  /^https:\/\/docs\.google\.com\/forms\/d\/e\/[\w-]+\/formResponse$/.test(url);
