// Compliance module, the part more than one person works on: open questions,
// bank transactions that need a category or a reason, and who may answer them.
// Contract: supabase/migrations/20261226230000_compliance_module.sql.
//
// PRIVACY: this repository is public. Questions, payees, amounts and names
// live only in the database. Nothing real belongs in this file or its tests.
//
// Saving here never touches QuickBooks: these tables are the worksheet the
// books are posted from.
import { NOT_LOADED, NOT_SAVED, areaLabel, runQuery, shortDate, text } from "./financialCompliance.js";
import { chicagoToday, formatChicagoDate, formatChicagoDateTime } from "./timeclock.js";

export const RECEIPTS = [
  { id: "unknown", label: "Not known" },
  { id: "yes", label: "Yes" },
  { id: "no", label: "No" },
];

export const NEED_FILTERS = [
  { id: "answer", label: "Needs an answer" },
  { id: "confirm", label: "Please confirm" },
  { id: "ready", label: "Looks right" },
  { id: "all", label: "All" },
];

// The database's limits (check constraints in the migration).
export const ANSWER_MAX = 4000;
const CHOICES_MIN = 2;
const CHOICES_MAX = 12;

const CATEGORY_KINDS = [
  { id: "spending", label: "Spending" },
  { id: "income", label: "Income" },
  { id: "neither", label: "Neither spending nor income" },
];

// What saveAnswer() needs to know about each kind of row. `keys` are the
// answer fields: the only ones an answer-only person can change.
export const QUESTION = {
  table: "compliance_questions",
  keys: ["answer", "answer_note"],
  columns:
    "id,item_id,area,question,context,who_knows,choices,answer,answer_note,answered_by,answered_at,shared,position,updated_at",
};
export const TRANSACTION = {
  table: "compliance_transactions",
  keys: ["category", "purpose", "receipt"],
  columns:
    "id,item_id,txn_date,amount,payee,description,need,reason,suggested_category,category,purpose,receipt,answered_by,answered_at,posted_at,shared,updated_at",
};

const plural = (count, one, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;
const byText = (a, b) => text(a).localeCompare(text(b), "en", { sensitivity: "base" });
const byPosition = (a, b) => Number(a.position || 0) - Number(b.position || 0);

// A timestamp as the day it was in Chicago: "Jan 4".
export const dayOf = (timestamp, today = chicagoToday()) => shortDate(formatChicagoDate(timestamp), today);

// ── Names ────────────────────────────────────────────────────

// A lookup from profile id to the name to show.
export function nameLookup(teamMembers) {
  const names = new Map((teamMembers || []).map((member) => [member.id, text(member.full_name) || text(member.email)]));
  return (id) => names.get(id) || "someone on the team";
}

// "Answered by Robin Sample, Jan 4". Empty while there is no answer.
export function answeredBy(row, nameOf, today = chicagoToday()) {
  return row?.answered_at ? `Answered by ${nameOf(row.answered_by)}, ${dayOf(row.answered_at, today)}` : "";
}

// ── Questions ────────────────────────────────────────────────

export const isAnswered = (question) => Boolean(text(question?.answer));

// Open ones in their set order, then the answered ones, newest answer first.
export function groupQuestions(questions) {
  const open = (questions || [])
    .filter((question) => !isAnswered(question))
    .sort((a, b) => byPosition(a, b) || byText(a.question, b.question));
  const answered = (questions || [])
    .filter(isAnswered)
    .sort((a, b) => (Date.parse(b.answered_at) || 0) - (Date.parse(a.answered_at) || 0) || byText(a.question, b.question));
  return [
    { id: "open", label: "Open", questions: open },
    { id: "answered", label: "Answered", questions: answered },
  ].filter((group) => group.questions.length);
}

export function questionFacts(question) {
  const facts = [areaLabel(question?.area)];
  if (text(question?.who_knows)) facts.unshift(`Who knows: ${text(question.who_knows)}`);
  return facts;
}

// The choices to offer, keeping a saved answer that is no longer among them.
export function answerChoices(question) {
  const choices = question?.choices || [];
  const saved = text(question?.answer);
  return !saved || choices.includes(saved) ? choices : [...choices, saved];
}

export function choiceList(value) {
  return [...new Set(text(value).split(/\r?\n/).map((line) => line.trim()).filter(Boolean))];
}

export function questionForm(question = null) {
  return {
    question: question?.question || "",
    context: question?.context || "",
    who_knows: question?.who_knows || "",
    area: question?.area || "other",
    item_id: question?.item_id || "",
    choices: (question?.choices || []).join("\n"),
    shared: Boolean(question?.shared),
  };
}

function questionRow(form) {
  const choices = choiceList(form.choices);
  return {
    question: text(form.question),
    context: text(form.context) || null,
    who_knows: text(form.who_knows) || null,
    area: form.area,
    item_id: form.item_id || null,
    choices: choices.length ? choices : null,
    shared: Boolean(form.shared),
  };
}

// Every column for a new question, only what changed for a saved one.
export function questionPatch(question, form) {
  const after = questionRow(form);
  if (!question) return after;
  const before = questionRow(questionForm(question));
  return Object.fromEntries(
    Object.entries(after).filter(([key, value]) => JSON.stringify(value) !== JSON.stringify(before[key])),
  );
}

export function questionProblems(form) {
  const problems = {};
  if (!text(form.question)) problems.question = "Write the question.";
  const count = choiceList(form.choices).length;
  if (count && (count < CHOICES_MIN || count > CHOICES_MAX)) {
    problems.choices = `Give ${CHOICES_MIN} to ${CHOICES_MAX} choices, one per line, or leave this empty.`;
  }
  return problems;
}

// ── Transactions ─────────────────────────────────────────────

// A category is what answers a transaction. A reason alone is kept, but the
// row stays open.
export const isClassified = (row) => Boolean(text(row?.category));
const isWaiting = (row, need) => row.need === need && !isClassified(row);

// Someone changed the answer after it was entered in the books.
export function changedAfterPosting(row) {
  return Boolean(row?.posted_at && row?.answered_at) && Date.parse(row.answered_at) > Date.parse(row.posted_at);
}

// When a row was entered in the books. Never earlier than its answer, so a
// computer with a slow clock does not make the answer look changed since.
export function postedNow(row, now = Date.now()) {
  return new Date(Math.max(now, Date.parse(row?.answered_at) || 0)).toISOString();
}

export function payeeName(row) {
  return text(row?.payee) || text(row?.description) || "No name on the bank line";
}

// { shown: "-$1,600.00", spoken: "Paid out $1,600.00" }
export function signedAmount(amount) {
  const number = Number(amount) || 0;
  const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(Math.abs(number));
  if (!number) return { shown: money, spoken: money };
  return number < 0
    ? { shown: `-${money}`, spoken: `Paid out ${money}` }
    : { shown: `+${money}`, spoken: `Received ${money}` };
}

// Accents and case do not matter in a search.
const searchable = (value) => text(value).normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

// The rows to show, oldest first.
export function filterTransactions(rows, { need = "answer", showAnswered = false, search = "", itemId = "" } = {}) {
  const words = searchable(search).split(/\s+/).filter(Boolean);
  return (rows || [])
    .filter((row) => {
      if (need !== "all" && row.need !== need) return false;
      if (!showAnswered && isClassified(row)) return false;
      if (itemId && row.item_id !== itemId) return false;
      if (!words.length) return true;
      const haystack = searchable(`${row.payee || ""} ${row.description || ""}`);
      return words.every((word) => haystack.includes(word));
    })
    .sort((a, b) => text(a.txn_date).localeCompare(text(b.txn_date)) || byText(a.payee, b.payee) || byText(a.id, b.id));
}

// The row to open after `id` is saved: the next one still open, starting over
// from the top at the end. Empty when none is left.
export function nextOpenId(rows, id) {
  const at = rows.findIndex((row) => row.id === id);
  const order = [...rows.slice(at + 1), ...rows.slice(0, Math.max(at, 0))];
  return order.find((row) => !isClassified(row))?.id || "";
}

// The form a row opens with. A good or safe guess is filled in, to be
// confirmed with one press. For "answer" nobody knows, so the box stays empty.
export function transactionForm(row) {
  const guess = row?.need === "confirm" || row?.need === "ready" ? text(row.suggested_category) : "";
  return {
    category: text(row?.category) || guess,
    purpose: row?.purpose || "",
    receipt: row?.receipt || "unknown",
  };
}

// Categories under their kinds, for the select. Names in `keep` (a saved or
// suggested category) stay on offer even when the list no longer has them.
export function categoryGroups(categories, keep = []) {
  const known = new Set((categories || []).map((category) => category.name));
  const missing = [...new Set(keep.map(text))].filter((name) => name && !known.has(name));
  const groups = CATEGORY_KINDS.map((kind) => ({
    ...kind,
    names: (categories || [])
      .filter((category) => category.kind === kind.id)
      .sort((a, b) => byPosition(a, b) || byText(a.name, b.name))
      .map((category) => category.name),
  }));
  return [...groups, { id: "missing", label: "Not on the list now", names: missing }].filter((group) => group.names.length);
}

export const CSV_HEADERS = [
  "Date", "Payee", "Amount", "Bank description", "Suggested category", "Category", "What it was for",
  "Receipt", "Answered by", "Answered at", "Board can see this", "Entered in QuickBooks",
];

// Text that a spreadsheet would run as a formula is marked as text.
const csvText = (value) => (/^[=+\-@]/.test(text(value)) ? `'${text(value)}` : text(value));

// Every transaction, whatever the filters show.
export function csvRows(rows, nameOf) {
  return filterTransactions(rows, { need: "all", showAnswered: true }).map((row) => [
    row.txn_date,
    csvText(row.payee),
    Number(row.amount).toFixed(2),
    csvText(row.description),
    csvText(row.suggested_category),
    csvText(row.category),
    csvText(row.purpose),
    RECEIPTS.find((receipt) => receipt.id === row.receipt)?.label || RECEIPTS[0].label,
    row.answered_at ? csvText(nameOf(row.answered_by)) : "",
    row.answered_at ? formatChicagoDateTime(row.answered_at) : "",
    row.shared ? "Yes" : "No",
    row.posted_at ? formatChicagoDateTime(row.posted_at) : "",
  ]);
}

// ── Sentences ────────────────────────────────────────────────

const countOpen = (questions) => (questions || []).filter((question) => !isAnswered(question)).length;

// Added to the header sentence for full access.
export function openQuestionsText(questions) {
  const open = countOpen(questions);
  return open ? `${plural(open, "question")} open.` : "";
}

// The line under the title for someone who only answers.
export function answersSummary(questions, transactions) {
  const open = countOpen(questions);
  const needed = (transactions || []).filter((row) => isWaiting(row, "answer")).length;
  const confirm = (transactions || []).filter((row) => isWaiting(row, "confirm")).length;
  const parts = [open && plural(open, "question"), needed && plural(needed, "transaction")].filter(Boolean);
  const first = parts.length
    ? `${parts.join(" and ")} ${open + needed === 1 ? "needs" : "need"} an answer.`
    : "Nothing needs an answer right now.";
  return confirm ? `${first} ${plural(confirm, "transaction")} to confirm.` : first;
}

// One line in a to-do about its transactions, and the filter that shows them.
export function linkedTransactions(rows, itemId) {
  const linked = itemId ? (rows || []).filter((row) => row.item_id === itemId) : [];
  if (!linked.length) return null;
  const all = plural(linked.length, "transaction");
  const answer = linked.filter((row) => isWaiting(row, "answer")).length;
  if (answer) return { need: "answer", text: `${answer} of ${all} still ${answer === 1 ? "needs" : "need"} an answer` };
  const confirm = linked.filter((row) => isWaiting(row, "confirm")).length;
  if (confirm) return { need: "confirm", text: `${confirm} of ${all} still to confirm` };
  return { need: "all", text: `Nothing left to answer on ${all}` };
}

// An answer in words, for showing the other person's when two answer at once.
export function answerLines(kind, row) {
  if (kind === QUESTION) return [text(row.answer), text(row.answer_note)].filter(Boolean);
  const receipt = RECEIPTS.find((entry) => entry.id === row.receipt);
  return [text(row.category), text(row.purpose), receipt?.id === "unknown" ? "" : `Receipt: ${receipt?.label}`].filter(
    Boolean,
  );
}

// ── Supabase calls ───────────────────────────────────────────

// Questions, transactions and categories. Row level security decides which
// rows come back: all of them with full access, the shared ones otherwise.
export async function loadAnswers(supabase) {
  const [questions, transactions, categories] = await Promise.all([
    runQuery(supabase.from(QUESTION.table).select(QUESTION.columns), NOT_LOADED),
    runQuery(supabase.from(TRANSACTION.table).select(TRANSACTION.columns), NOT_LOADED),
    runQuery(supabase.from("compliance_categories").select("name,kind,hint,position"), NOT_LOADED),
  ]);
  return {
    questions: questions.data || [],
    transactions: transactions.data || [],
    categories: categories.data || [],
    error: questions.error || transactions.error || categories.error,
  };
}

export const sameAnswer = (kind, a, b) => kind.keys.every((key) => (a?.[key] ?? null) === (b?.[key] ?? null));

const readRow = (supabase, kind, id) =>
  runQuery(supabase.from(kind.table).select(kind.columns).eq("id", id).maybeSingle(), NOT_SAVED);

// Saves an answer without writing over someone else's.
//   row     the newest copy this page has (its updated_at guards the update)
//   base    the row as it was when the person started typing
//   fields  the answer to save
// Returns { data } when saved, { conflict: row } when someone else answered in
// the meantime, or { error }. A change to anything but the answer, such as
// sharing the row, is no reason to stop: the save is tried again on top of it.
export async function saveAnswer(supabase, kind, { row, base, fields }) {
  let current = row;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    if (!sameAnswer(kind, current, base)) {
      return sameAnswer(kind, current, fields) ? { data: current, error: "" } : { conflict: current, error: "" };
    }
    const saved = await runQuery(
      supabase
        .from(kind.table)
        .update(fields)
        .eq("id", row.id)
        .eq("updated_at", current.updated_at)
        .select(kind.columns)
        .maybeSingle(),
      NOT_SAVED,
    );
    if (saved.data || !saved.missed) return saved;
    // Nothing matched: the row changed, or is gone. Read what is there now.
    const latest = await readRow(supabase, kind, row.id);
    if (latest.error) return latest;
    current = latest.data;
  }
  return { data: null, error: `${NOT_SAVED} Someone else is changing it right now. Try again in a moment.` };
}

// Full access only: anything on a question or transaction besides its answer.
export async function saveRow(supabase, kind, id, fields, failed = NOT_SAVED) {
  const table = supabase.from(kind.table);
  const query = id ? table.update(fields).eq("id", id) : table.insert(fields);
  return runQuery(query.select(kind.columns).maybeSingle(), failed);
}

export async function deleteQuestion(supabase, id) {
  return runQuery(
    supabase.from(QUESTION.table).delete().eq("id", id).select("id").maybeSingle(),
    "This was not deleted.",
  );
}

// ── People ───────────────────────────────────────────────────
// Full access is given and taken away only in the database. Here a person can
// be added to, or removed from, the ones who only answer.

export async function loadPeople(supabase) {
  return runQuery(supabase.from("compliance_viewers").select("profile_id,access"), "Could not load the list of people.");
}

export async function addPerson(supabase, profileId) {
  return runQuery(
    supabase
      .from("compliance_viewers")
      .insert({ profile_id: profileId, access: "answers" })
      .select("profile_id,access")
      .maybeSingle(),
    "They were not added.",
  );
}

export async function removePerson(supabase, profileId) {
  return runQuery(
    supabase
      .from("compliance_viewers")
      .delete()
      .eq("profile_id", profileId)
      .eq("access", "answers")
      .select("profile_id")
      .maybeSingle(),
    "They were not removed.",
  );
}
