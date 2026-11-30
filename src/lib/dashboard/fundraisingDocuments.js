// Fundraising > Grants > Documents: the standing documents grant applications
// ask for. Contract: docs/fundraising-live/05-grant-documents.md.
// Rows live in public.fundraising_documents; files live in the private
// fundraising-docs bucket and open through short-lived signed URLs.

export const DOCUMENT_BUCKET = "fundraising-docs";
export const SIGNED_URL_SECONDS = 120;
// The bucket limit is 26214400 bytes (25 MB).
export const MAX_FILE_BYTES = 25 * 1024 * 1024;

export const DOCUMENT_CATEGORIES = [
  { id: "legal", label: "Legal and tax status" },
  { id: "financial", label: "Financials" },
  { id: "governance", label: "Board and governance" },
  { id: "program", label: "Program and impact" },
  { id: "application", label: "Past applications" },
  { id: "other", label: "Other" },
];

export const DOCUMENT_STATUSES = [
  { id: "current", label: "Current" },
  { id: "needs_review", label: "Needs review" },
  { id: "archived", label: "Archived" },
];

// The bucket's allowed types, with the extensions used when a browser
// reports no type (or a vague one) for a file.
const EXTENSION_TYPES = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  csv: "text/csv",
  txt: "text/plain",
};
export const ALLOWED_MIME_TYPES = Array.from(new Set(Object.values(EXTENSION_TYPES)));
// For the file input's accept attribute.
export const ACCEPT_ATTRIBUTE = [
  ...Object.keys(EXTENSION_TYPES).map((ext) => `.${ext}`),
  ...ALLOWED_MIME_TYPES,
].join(",");
export const ALLOWED_TYPES_LABEL = "PDF, Word, Excel, PowerPoint, PNG, JPEG, CSV or plain text";

const DOCUMENT_COLUMNS =
  "id,title,category,description,fiscal_year,status,storage_path,file_name,mime_type,size_bytes,external_url,position,created_at,updated_at";

// ── Pure helpers ─────────────────────────────────────────────

const CATEGORY_LABELS = Object.fromEntries(DOCUMENT_CATEGORIES.map((c) => [c.id, c.label]));
const STATUS_LABELS = Object.fromEntries(DOCUMENT_STATUSES.map((s) => [s.id, s.label]));

export function categoryLabel(id) {
  return CATEGORY_LABELS[id] || CATEGORY_LABELS.other;
}

export function statusLabel(id) {
  return STATUS_LABELS[id] || STATUS_LABELS.current;
}

// 0 B, 812 B, 14 KB, 2.4 MB. Empty for a missing or invalid size.
export function formatFileSize(bytes) {
  if (bytes === null || bytes === undefined || bytes === "") return "";
  const value = Number(bytes);
  if (!Number.isFinite(value) || value < 0) return "";
  if (value < 1024) return `${Math.round(value)} B`;
  if (value < 1024 * 1024) return `${Math.round(value / 1024)} KB`;
  const mb = value / (1024 * 1024);
  return `${mb < 10 ? mb.toFixed(1) : Math.round(mb)} MB`;
}

export function fileExtension(name) {
  const match = /\.([a-z0-9]+)$/i.exec(String(name || ""));
  return match ? match[1].toLowerCase() : "";
}

// The type to store and upload with: the browser's own when it is allowed,
// otherwise the one the extension implies. Empty when neither is allowed.
export function resolveMimeType(file) {
  const reported = String(file?.type || "").toLowerCase();
  const fromExtension = EXTENSION_TYPES[fileExtension(file?.name)] || "";
  // Some browsers call a .csv "application/vnd.ms-excel"; trust the extension.
  if (fromExtension && reported !== fromExtension && fromExtension === "text/csv") {
    return fromExtension;
  }
  if (ALLOWED_MIME_TYPES.includes(reported)) return reported;
  return fromExtension;
}

// Letters, digits, dot, dash and underscore only, for the storage path.
export function safeFileName(name) {
  const cleaned = String(name || "")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\s+/g, "-")
    .replace(/[^A-Za-z0-9._-]/g, "")
    .replace(/-{2,}/g, "-")
    .replace(/^[.-]+/, "");
  const trimmed = cleaned.length > 120 ? cleaned.slice(cleaned.length - 120) : cleaned;
  return trimmed || "document";
}

export function isHttpsUrl(value) {
  const text = String(value || "").trim();
  if (!/^https:\/\/\S+$/i.test(text)) return false;
  try {
    const url = new URL(text);
    return url.protocol === "https:" && Boolean(url.hostname);
  } catch {
    return false;
  }
}

// Empty when the file can be uploaded, otherwise the reason it cannot.
export function fileProblem(file) {
  if (!file) return "Choose a file to upload.";
  if (!resolveMimeType(file)) return `That file type is not allowed. Use ${ALLOWED_TYPES_LABEL}.`;
  if (Number(file.size) > MAX_FILE_BYTES) {
    return `That file is ${formatFileSize(file.size)}. Files must be 25 MB or smaller.`;
  }
  if (!(Number(file.size) > 0)) return "That file is empty.";
  return "";
}

// Checks a dialog draft before saving. `source` is "file" or "link";
// `keepSource` is true when editing and the stored source is left alone.
// Returns { field: message } for every problem, empty when it can be saved.
export function validateDocumentDraft({ title, source, url, file, keepSource = false } = {}) {
  const errors = {};
  if (!String(title || "").trim()) errors.title = "Give the document a title.";
  if (keepSource) return errors;
  if (source === "link") {
    if (!String(url || "").trim()) errors.url = "Paste the link.";
    else if (!isHttpsUrl(url)) errors.url = "Use a full link that starts with https:// and has no spaces.";
  } else if (source === "file") {
    const problem = fileProblem(file);
    if (problem) errors.file = problem;
  } else {
    errors.source = "Choose a file to upload or paste a link.";
  }
  return errors;
}

// Groups rows under the category order above, hiding empty groups and, unless
// asked, archived rows. Inside a group: position, then title.
export function groupDocuments(documents, { showArchived = false } = {}) {
  const visible = (documents || []).filter((doc) => showArchived || doc.status !== "archived");
  return DOCUMENT_CATEGORIES.map((category) => ({
    ...category,
    documents: visible
      .filter((doc) => (CATEGORY_LABELS[doc.category] ? doc.category : "other") === category.id)
      .sort(
        (a, b) =>
          Number(a.position || 0) - Number(b.position || 0) ||
          String(a.title || "").localeCompare(String(b.title || ""), "en", { sensitivity: "base" }),
      ),
  })).filter((group) => group.documents.length);
}

export function countArchived(documents) {
  return (documents || []).filter((doc) => doc.status === "archived").length;
}

// ── Supabase calls ───────────────────────────────────────────
// Each returns { data, error } like the supabase client.

export async function loadDocuments(supabase) {
  return supabase
    .from("fundraising_documents")
    .select(DOCUMENT_COLUMNS)
    .order("category", { ascending: true })
    .order("position", { ascending: true })
    .order("title", { ascending: true });
}

// Uploads to a fresh path (the bucket refuses overwrites) and returns the
// source fields to write on the row.
export async function uploadDocumentFile(supabase, file) {
  const contentType = resolveMimeType(file);
  const path = `${crypto.randomUUID()}/${safeFileName(file.name)}`;
  const { error } = await supabase.storage
    .from(DOCUMENT_BUCKET)
    .upload(path, file, { contentType, upsert: false });
  if (error) return { data: null, error };
  return {
    data: {
      storage_path: path,
      file_name: file.name,
      mime_type: contentType,
      size_bytes: file.size,
    },
    error: null,
  };
}

export async function insertDocument(supabase, fields) {
  return supabase.from("fundraising_documents").insert(fields).select(DOCUMENT_COLUMNS).single();
}

export async function updateDocument(supabase, id, fields) {
  return supabase
    .from("fundraising_documents")
    .update(fields)
    .eq("id", id)
    .select(DOCUMENT_COLUMNS)
    .single();
}

export async function setDocumentStatus(supabase, id, status) {
  return updateDocument(supabase, id, { status });
}

// Saves a dialog draft. `fields` are the text fields; `source` is
// { kind: "file", file } | { kind: "link", url } | null to keep the stored one.
// A file is uploaded first, then the row is written. If the row write fails
// after an upload, the file stays (only an admin can remove it) and
// `orphanedPath` says so.
export async function saveDocument(supabase, { id = null, fields, source = null }) {
  const row = { ...fields };
  if (source?.kind === "file") {
    const upload = await uploadDocumentFile(supabase, source.file);
    if (upload.error) return { data: null, error: upload.error, stage: "upload" };
    Object.assign(row, upload.data, { external_url: null });
  } else if (source?.kind === "link") {
    Object.assign(row, {
      external_url: String(source.url).trim(),
      storage_path: null,
      file_name: null,
      mime_type: null,
      size_bytes: null,
    });
  }

  const result = id ? await updateDocument(supabase, id, row) : await insertDocument(supabase, row);
  if (result.error) {
    return {
      data: null,
      error: result.error,
      stage: "row",
      orphanedPath: source?.kind === "file" ? row.storage_path : null,
    };
  }
  return { data: result.data, error: null };
}

export async function createDocumentSignedUrl(supabase, doc) {
  return supabase.storage
    .from(DOCUMENT_BUCKET)
    .createSignedUrl(doc.storage_path, SIGNED_URL_SECONDS, { download: doc.file_name || true });
}

// Admin only. Deletes the row, then its stored file. A delete by anyone else
// matches no rows without an error, so a zero-row result is reported.
export async function deleteDocument(supabase, doc) {
  const { data, error } = await supabase
    .from("fundraising_documents")
    .delete()
    .eq("id", doc.id)
    .select("id");
  if (error) return { error, fileError: null };
  if (!data?.length) {
    return { error: new Error("The document was not deleted. Only an admin can delete documents."), fileError: null };
  }
  if (!doc.storage_path) return { error: null, fileError: null };
  const removal = await supabase.storage.from(DOCUMENT_BUCKET).remove([doc.storage_path]);
  return { error: null, fileError: removal.error || null };
}
