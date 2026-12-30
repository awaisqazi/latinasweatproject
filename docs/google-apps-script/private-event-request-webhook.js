/**
 * Private & Corporate Events Interest Form  ->  Admin Dashboard
 * (Studio Spaces > Private Events)
 *
 * Reference copy of a STANDALONE Apps Script project owned by
 * collab@latinasweatproject.com, built like event-request-webhook.js. It sends
 * every submission, from the public /privateevents page or the Google Form
 * itself, to public.private_event_requests through the RPC
 * submit_private_event_request.
 *
 * - The dedupe key is the Google response id, so syncAllPrivateEventResponses
 *   is always safe to run again: new rows are refreshed, and a request someone
 *   already answered is never touched.
 * - Questions are matched by their title in lower case, first by the exact
 *   title and then by the words in it, so small wording changes keep working.
 *   A question that is new, renamed past recognition or removed never stops a
 *   submission: every answer also goes along in p_payload under its own title,
 *   and the dashboard shows it.
 * - Date, time and guest count are free text. They are sent exactly as
 *   written. Staff confirm the real date and time in the dashboard.
 * - A send that still fails after three tries throws, so Google emails the
 *   script's owner. Run syncAllPrivateEventResponses afterwards.
 *
 * SETUP (once): new project at script.google.com, paste this, fill in CONFIG,
 * and add the secret under Project Settings > Script Properties as
 * PRIVATE_EVENT_REQUEST_SECRET. Then run createPrivateEventTrigger (authorize
 * when asked), and syncAllPrivateEventResponses to bring in the responses so
 * far.
 *
 * The secret's value is in app_private.settings under
 * 'private_event_request_secret'. It is a Script Property, not code, so the
 * code can be read and copied without showing it. Never save it in this
 * repository.
 */

const SECRET_PROPERTY = "PRIVATE_EVENT_REQUEST_SECRET";
const CONFIG = {
  FORM_ID: "PASTE THE FORM ID", // from the form's edit link: /forms/d/<this part>/edit
  SUPABASE_URL: "PASTE THE PROJECT URL",
  SUPABASE_KEY: "PASTE THE PUBLISHABLE KEY",
};

// exact: today's titles. words: what still identifies the question if someone
// rewords it. Order matters: the first question that fits a field takes it,
// and one question fills one field.
const FIELDS = [
  { key: "email", exact: ["email", "email address"], words: /\be-?mail\b/ },
  { key: "phone", exact: ["phone", "phone number"], words: /\bphone\b/ },
  { key: "organization", exact: ["company or organization"], words: /\b(company|organi[sz]ation|business)\b/ },
  { key: "date", exact: ["date of event"], words: /\bdate\b/ },
  { key: "guests", exact: ["guest count"], words: /\b(guest count|how many (guests|people)|number of (guests|people)|headcount)\b/ },
  { key: "time", exact: ["time (including setup and cleanup)"], words: /^(event )?times?\b|\b(start|setup and cleanup) times?\b|what time\b/ },
  { key: "setting", exact: ["cocktail or seated event?"], words: /\b(cocktail|seated)\b/ },
  { key: "catering", exact: ["are you catering food or alcohol?"], words: /\b(catering|alcohol)\b/ },
  { key: "event_type", exact: ["what type of event are you hosting? is it ticketed?"], words: /\b(type|kind) of event\b/ },
  { key: "notes", exact: ["anything else we should know", "anything else we should know?"], words: /\banything else\b/ },
  { key: "heard", exact: ["how did you hear about us?"], words: /\bhear about\b/ },
  { key: "name", exact: ["name", "full name", "your name"], words: /^(your |contact |first and last |full )?name\b/ },
];

function onPrivateEventSubmit(e) {
  sendPrivateEventRequest(e.response);
}

function sendPrivateEventRequest(response) {
  const payload = readAnswers(response);
  const mapped = mapAnswers(payload);
  // When the form collects emails itself there is no Email question.
  if (!mapped.email && response.getRespondentEmail) mapped.email = response.getRespondentEmail() || "";

  const result = fetchWithRetry(CONFIG.SUPABASE_URL + "/rest/v1/rpc/submit_private_event_request", {
    method: "post",
    contentType: "application/json",
    headers: { apikey: CONFIG.SUPABASE_KEY, Authorization: "Bearer " + CONFIG.SUPABASE_KEY },
    payload: JSON.stringify({
      p_secret: requestSecret(),
      p_response_id: response.getId(),
      p_submitted_at: response.getTimestamp().toISOString(),
      p_answers: mapped,
      p_payload: payload,
    }),
    muteHttpExceptions: true,
  });
  Logger.log("Sent %s", response.getId());
  return result;
}

function requestSecret() {
  const secret = (PropertiesService.getScriptProperties().getProperty(SECRET_PROPERTY) || "").trim();
  if (!secret) throw new Error("Add the script property " + SECRET_PROPERTY + " first.");
  return secret;
}

/** Every answer by question title. Two questions with one title both survive. */
function readAnswers(response) {
  const out = {};
  response.getItemResponses().forEach(function (item) {
    const title = cleanTitle(item.getItem().getTitle()) || "Untitled question";
    const raw = item.getResponse();
    const value = (Array.isArray(raw) ? raw : [raw])
      .filter(function (v) { return v !== "" && v !== null && v !== undefined; })
      .join(", ")
      .trim();
    if (!value) return;
    let key = title;
    for (let n = 2; key in out; n += 1) key = title + " (" + n + ")";
    out[key] = value;
  });
  return out;
}

/** { "Date of event": "..." } -> { date: "..." } */
function mapAnswers(payload) {
  const out = {};
  const left = Object.keys(payload);
  const take = function (field, fits) {
    if (field.key in out) return;
    const i = left.findIndex(function (title) { return fits(title.toLowerCase()); });
    if (i >= 0) out[field.key] = payload[left.splice(i, 1)[0]];
  };
  FIELDS.forEach(function (f) { take(f, function (t) { return f.exact.indexOf(t) >= 0; }); });
  FIELDS.forEach(function (f) { take(f, function (t) { return f.words.test(t); }); });
  return out;
}

function fetchWithRetry(url, options) {
  const delaysMs = [0, 2000, 4000];
  let lastError = "";
  for (let attempt = 0; attempt < delaysMs.length; attempt += 1) {
    if (delaysMs[attempt]) Utilities.sleep(delaysMs[attempt]);
    let res;
    try {
      res = UrlFetchApp.fetch(url, options);
    } catch (err) {
      lastError = String(err);
      continue;
    }
    const code = res.getResponseCode();
    if (code < 300) return res.getContentText();
    lastError = "HTTP " + code + ": " + res.getContentText();
    // A wrong secret or a broken request will not heal on its own.
    if (code >= 400 && code < 500) break;
  }
  throw new Error("Private event request sync failed. " + lastError);
}

/** Backfill and repair. Safe to run at any time. */
function syncAllPrivateEventResponses() {
  const responses = FormApp.openById(CONFIG.FORM_ID).getResponses();
  const failures = [];
  responses.forEach(function (response) {
    try {
      sendPrivateEventRequest(response);
    } catch (err) {
      failures.push(response.getId() + ": " + err);
    }
  });
  Logger.log("Synced %s of %s responses.", responses.length - failures.length, responses.length);
  if (failures.length) throw new Error("Some responses failed to sync:\n" + failures.join("\n"));
}

function createPrivateEventTrigger() {
  requestSecret(); // no trigger without it: every submission would fail
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === "onPrivateEventSubmit") ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger("onPrivateEventSubmit").forForm(FormApp.openById(CONFIG.FORM_ID)).onFormSubmit().create();
  Logger.log("Trigger installed.");
}

function cleanTitle(title) {
  return String(title || "").replace(/\s+/g, " ").trim();
}
