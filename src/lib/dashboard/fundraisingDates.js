// Key dates (public.fundraising_dates) and shared folders
// (public.fundraising_grant_folders) for grants. The Google Script in
// scripts/google/grant-folders/ turns them into a Drive folder and a Google
// Calendar; this file only reads and edits the database.
//
// Before the migration lands, every loader answers "nothing here yet" with
// missing: true, so the panels stay hidden instead of showing an error.

import { formatDateOnlyLabel } from "./timeclock.js";
import { isForbiddenError, isMissingError } from "./fundraisingThanks.js";

export const DATE_COLUMNS =
  "id,prospect_id,happens_on,label,kind,certainty,notes,source_url,done";
export const FOLDER_COLUMNS = "prospect_id,status,folder_url,files,error,requested_at";

export const DATE_KINDS = [
  { value: "deadline", label: "Due" },
  { value: "opens", label: "Opens" },
  { value: "session", label: "Session or visit" },
  { value: "decision", label: "Decision" },
  { value: "report", label: "Report due" },
  { value: "event", label: "Event" },
  { value: "team", label: "Team date" },
];

export function dateKindLabel(kind) {
  return DATE_KINDS.find((option) => option.value === kind)?.label || "Date";
}

// "Due (expected)" when the date follows last year's pattern.
export function dateHeading(entry) {
  if (entry?.done) return "Done";
  return `${dateKindLabel(entry?.kind)}${entry?.certainty === "expected" ? " (expected)" : ""}`;
}

export function sortDates(dates) {
  return [...(dates || [])].sort(
    (a, b) => String(a.happens_on).localeCompare(String(b.happens_on)) || String(a.label).localeCompare(String(b.label)),
  );
}

// { ok, values, error } for the small add and edit form.
export function validateDate(draft) {
  const label = String(draft?.label ?? "").trim();
  const day = String(draft?.happens_on ?? "").trim();
  const url = String(draft?.source_url ?? "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return { ok: false, error: "Pick the date." };
  if (!label) return { ok: false, error: "Say what is due, for example Letter of inquiry." };
  if (label.length > 200) return { ok: false, error: "Keep the name under 200 characters." };
  if (url && !/^https:\/\/\S+$/i.test(url)) return { ok: false, error: "The link should start with https://" };
  return {
    ok: true,
    values: {
      happens_on: day,
      label,
      kind: DATE_KINDS.some((option) => option.value === draft.kind) ? draft.kind : "deadline",
      certainty: draft.certainty === "expected" ? "expected" : "confirmed",
      source_url: url || null,
    },
  };
}

export function saveErrorMessage(error) {
  if (!error) return "";
  if (error.code === "23505") return "That date is already on the list.";
  if (isForbiddenError(error)) return "Your account cannot change these dates.";
  return error.message || "That did not save. Try again.";
}

function answer({ data, error }, empty) {
  if (!error) return { data: data ?? empty, error: null, missing: false };
  if (isMissingError(error)) return { data: empty, error: null, missing: true };
  return { data: empty, error, missing: false };
}

// All dates, one grant's dates (prospectId), or only team dates (null).
export async function loadDates(supabase, { prospectId } = {}) {
  let query = supabase.from("fundraising_dates").select(DATE_COLUMNS).order("happens_on").limit(1000);
  if (prospectId === null) query = query.is("prospect_id", null);
  else if (prospectId) query = query.eq("prospect_id", prospectId);
  return answer(await query, []);
}

export async function saveDate(supabase, { id, prospectId = null, values }) {
  const table = supabase.from("fundraising_dates");
  const query = id ? table.update(values).eq("id", id) : table.insert({ ...values, prospect_id: prospectId });
  return query.select(DATE_COLUMNS).maybeSingle();
}

export async function deleteDate(supabase, id) {
  return supabase.from("fundraising_dates").delete().eq("id", id);
}

export async function loadGrantFolder(supabase, prospectId) {
  return answer(
    await supabase.from("fundraising_grant_folders").select(FOLDER_COLUMNS).eq("prospect_id", prospectId).maybeSingle(),
    null,
  );
}

export async function requestGrantFolder(supabase, prospectId) {
  return supabase.rpc("request_grant_folder", { p_prospect: prospectId });
}

// { calendarUrl, folderUrl }: empty until the script has reported them.
export async function loadWorkspaceLinks(supabase) {
  const { data } = await supabase.rpc("grant_workspace_links");
  return workspaceLinks(data);
}

export function workspaceLinks(data) {
  const id = data?.calendar_id;
  const folder = String(data?.folder_url || "");
  return {
    calendarUrl: id ? `https://calendar.google.com/calendar/u/0/r?cid=${encodeURIComponent(id)}` : "",
    folderUrl: folder.startsWith("https://drive.google.com/") ? folder : "",
  };
}

// Only Google links are drawn as links, whatever the row holds.
export function folderFiles(folder) {
  return (Array.isArray(folder?.files) ? folder.files : []).filter(
    (file) => file?.name && /^https:\/\/(docs|drive)\.google\.com\//.test(String(file.url || "")),
  );
}

export function dayLabel(value) {
  return value ? formatDateOnlyLabel(value) : "";
}
