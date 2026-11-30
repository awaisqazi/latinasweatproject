// Grant documents library · pure helper tests.
// node src/lib/dashboard/test/fundraisingDocuments.test.mjs

import assert from "node:assert/strict";
import {
  MAX_FILE_BYTES,
  categoryLabel,
  countArchived,
  fileProblem,
  formatFileSize,
  groupDocuments,
  isHttpsUrl,
  resolveMimeType,
  safeFileName,
  validateDocumentDraft,
} from "../fundraisingDocuments.js";

let passed = 0;
const queue = [];
function test(name, fn) {
  queue.push([name, fn]);
}

test("category labels, unknown falls back to Other", () => {
  assert.equal(categoryLabel("legal"), "Legal and tax status");
  assert.equal(categoryLabel("application"), "Past applications");
  assert.equal(categoryLabel("nope"), "Other");
});

test("file sizes read plainly", () => {
  assert.equal(formatFileSize(null), "");
  assert.equal(formatFileSize(0), "0 B");
  assert.equal(formatFileSize(812), "812 B");
  assert.equal(formatFileSize(14 * 1024), "14 KB");
  assert.equal(formatFileSize(2.4 * 1024 * 1024), "2.4 MB");
  assert.equal(formatFileSize(18 * 1024 * 1024), "18 MB");
  assert.equal(formatFileSize(-5), "");
});

test("safe file names keep letters, digits, dot, dash, underscore", () => {
  assert.equal(safeFileName("2025 Form 990 (final).pdf"), "2025-Form-990-final.pdf");
  assert.equal(safeFileName("Año fiscal.xlsx"), "Ano-fiscal.xlsx");
  assert.equal(safeFileName("../../etc"), "etc");
  assert.equal(safeFileName("###"), "document");
  assert.match(safeFileName("x".repeat(300) + ".pdf"), /^x+\.pdf$/);
  assert.ok(safeFileName("x".repeat(300) + ".pdf").length <= 120);
});

test("https links only, no spaces", () => {
  assert.equal(isHttpsUrl("https://docs.google.com/spreadsheets/d/abc"), true);
  assert.equal(isHttpsUrl("http://example.com"), false);
  assert.equal(isHttpsUrl("https://exa mple.com"), false);
  assert.equal(isHttpsUrl("example.com"), false);
  assert.equal(isHttpsUrl("https://"), false);
});

test("mime type from the browser or the extension", () => {
  assert.equal(resolveMimeType({ name: "a.pdf", type: "application/pdf" }), "application/pdf");
  assert.equal(resolveMimeType({ name: "a.docx", type: "" }), "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
  assert.equal(resolveMimeType({ name: "a.csv", type: "application/vnd.ms-excel" }), "text/csv");
  assert.equal(resolveMimeType({ name: "a.zip", type: "application/zip" }), "");
  assert.equal(resolveMimeType({ name: "a.heic", type: "image/heic" }), "");
});

test("file problems: type, size, empty", () => {
  assert.equal(fileProblem({ name: "a.pdf", type: "application/pdf", size: 1000 }), "");
  assert.equal(fileProblem({ name: "a.pdf", type: "application/pdf", size: MAX_FILE_BYTES }), "");
  assert.match(fileProblem({ name: "a.pdf", type: "application/pdf", size: MAX_FILE_BYTES + 1 }), /25 MB/);
  assert.match(fileProblem({ name: "a.exe", type: "application/octet-stream", size: 10 }), /not allowed/);
  assert.match(fileProblem({ name: "a.pdf", type: "application/pdf", size: 0 }), /empty/);
  assert.match(fileProblem(null), /Choose a file/);
});

test("draft validation", () => {
  assert.deepEqual(validateDocumentDraft({ title: "", keepSource: true }), { title: "Give the document a title." });
  assert.deepEqual(validateDocumentDraft({ title: "990", keepSource: true }), {});
  assert.deepEqual(validateDocumentDraft({ title: "990", source: "link", url: "https://a.org/x" }), {});
  assert.ok(validateDocumentDraft({ title: "990", source: "link", url: "http://a.org" }).url);
  assert.ok(validateDocumentDraft({ title: "990", source: "link", url: "" }).url);
  assert.ok(validateDocumentDraft({ title: "990", source: "file", file: null }).file);
  assert.ok(validateDocumentDraft({ title: "990" }).source);
});

test("grouping: category order, hidden empties and archived, position then title", () => {
  const docs = [
    { id: "1", title: "Board list", category: "governance", position: 0, status: "current" },
    { id: "2", title: "IRS letter", category: "legal", position: 1, status: "current" },
    { id: "3", title: "Articles", category: "legal", position: 0, status: "current" },
    { id: "4", title: "Bylaws", category: "legal", position: 1, status: "needs_review" },
    { id: "5", title: "Old 990", category: "financial", position: 0, status: "archived" },
    { id: "6", title: "Mystery", category: "weird", position: 0, status: "current" },
  ];
  const groups = groupDocuments(docs);
  assert.deepEqual(groups.map((g) => g.id), ["legal", "governance", "other"]);
  assert.deepEqual(groups[0].documents.map((d) => d.id), ["3", "4", "2"]);
  const withArchived = groupDocuments(docs, { showArchived: true });
  assert.deepEqual(withArchived.map((g) => g.id), ["legal", "financial", "governance", "other"]);
  assert.equal(countArchived(docs), 1);
  assert.deepEqual(groupDocuments([]), []);
});

for (const [name, fn] of queue) {
  try {
    await fn();
    passed += 1;
  } catch (error) {
    console.error(`FAIL ${name}`);
    throw error;
  }
}
console.log(`${passed} tests passed`);
