// What private-event-notify does, with the outside world passed in, so the
// tests run without a network, a database or a mailbox.
//
// preview  builds the email and sends nothing
// send     claims it in the database, hands it to the mailer, and records
//          what the mailer said: sent, failed, or unknown when nobody can tell
//
// Never trusted from the browser: the address, the wording, or whether an
// email is due. `seen` is only compared with what the database says now.
import { buildEmail, type NoticeState } from "./email.ts";

export type DbError = { code?: string; message?: string };
export type Answer<T> = { data: T | null; error: DbError | null };

export type Deps = {
  userId: (token: string) => Promise<string | null>;
  prepare: (token: string, eventId: string, instructorId: string) => Promise<Answer<NoticeState & Record<string, unknown>>>;
  claim: (args: { eventId: string; instructorId: string; userId: string; seen: unknown }) => Promise<Answer<NoticeState & { notice_id: string }>>;
  finish: (noticeId: string, status: "sent" | "failed" | "unknown", error?: string) => Promise<Answer<unknown>>;
  /** null when the mailer address or secret is not set. */
  mailer: ((mail: { noticeId: string; to: string; subject: string; html: string; text: string }) => Promise<MailerAnswer>) | null;
};
export type MailerAnswer = { result: "sent" } | { result: "failed"; error: string } | { result: "unknown"; error: string };
export type Reply = { status: number; body: Record<string, unknown> };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const NOT_SET_UP = "The email sender is not set up yet. Nothing was sent.";
const NOTHING_DUE: Record<string, string> = {
  already_sent: "They already have these details. There is nothing new to send.",
  past: "This event is over, so there is nothing to send.",
  not_assigned: "They are not on this event, so there is nothing to send.",
};

const no = (code: string, message: string, status = 200): Reply => ({ status, body: { ok: false, code, message } });

function dbReply(error: DbError): Reply {
  if (error.code === "42501") return no("access", "Your account does not have Studio Spaces access.", 403);
  if (error.code === "PT409") return no("changed", error.message ?? "The event changed. Nothing was sent.");
  if (error.code === "P0001" || error.code === "P0002") return no("blocked", error.message ?? "Nothing was sent.");
  if (error.code === "PGRST202" || error.code === "42883") return no("not_set_up", NOT_SET_UP);
  return no("failed", "The dashboard could not read this event. Nothing was sent.");
}

export async function handle(token: string, body: Record<string, unknown>, deps: Deps): Promise<Reply> {
  const userId = token ? await deps.userId(token) : null;
  if (!userId) return no("access", "Sign in again. Nothing was sent.", 401);
  const eventId = String(body.eventId ?? "");
  const instructorId = String(body.instructorId ?? "");
  if (!UUID.test(eventId) || !UUID.test(instructorId)) return no("failed", "Pick an event and a person. Nothing was sent.", 400);

  // Runs as the signed-in person: the database checks their access.
  const state = await deps.prepare(token, eventId, instructorId);
  if (state.error || !state.data) return dbReply(state.error ?? {});

  if (body.action === "preview") {
    if (!state.data.kind) return no("nothing_due", NOTHING_DUE[String(state.data.reason)] ?? "There is nothing to send.");
    // Without a day and a time there is no email to show.
    if (Array.isArray(state.data.needs) && state.data.needs.includes("when")) return no("blocked", "Add the date, start time, length and place before you tell anyone.");
    return { status: 200, body: { ok: true, configured: !!deps.mailer, state: state.data, email: buildEmail(state.data) } };
  }
  if (body.action !== "send") return no("failed", "Unknown action. Nothing was sent.", 400);
  if (!deps.mailer) return no("not_set_up", NOT_SET_UP);

  const claim = await deps.claim({ eventId, instructorId, userId, seen: body.seen ?? null });
  if (claim.error || !claim.data) return dbReply(claim.error ?? {});
  const { notice_id: noticeId, to } = claim.data;

  let answer: MailerAnswer;
  try {
    answer = await deps.mailer({ noticeId, to: String(to), ...buildEmail(claim.data) });
  } catch {
    answer = { result: "unknown", error: "No answer from the mailer" };
  }
  const saved = await deps.finish(noticeId, answer.result, answer.result === "sent" ? undefined : answer.error);
  if (answer.result === "failed") {
    // The screen turns the reason into plain words (plainMailError).
    return { status: 200, body: { ok: false, code: "failed", message: "The email did not go out.", reason: answer.error } };
  }
  if (answer.result === "unknown") {
    return no("unclear", "The email sender did not answer, so we cannot tell if this went out. Look in the Sent folder of collab@latinasweatproject.com before you try again.");
  }
  if (saved.error) return no("unclear", "The email went out, but the dashboard could not record it. Do not send it again.");
  return { status: 200, body: { ok: true, noticeId } };
}

/** Reads the Apps Script answer. Anything but a clear yes or no is unknown. */
export function readMailer(status: number, text: string): MailerAnswer {
  let out: { ok?: unknown; error?: unknown } | null = null;
  try {
    out = JSON.parse(text);
  } catch {
    // An error page. The script may or may not have run.
  }
  if (out?.ok === true) return { result: "sent" };
  if (out?.ok === false) return { result: "failed", error: String(out.error ?? "No reason given").replace(/\s+/g, " ").slice(0, 200) };
  return { result: "unknown", error: `The mailer answered with status ${status} and no result` };
}
