<script>
  // Add or edit one grant document. A document is an uploaded file or a link
  // to a file kept elsewhere. When editing, the stored source stays unless a
  // new file or link is given. A new file is uploaded first, then the row is
  // written (docs/fundraising-live/05-grant-documents.md).
  import { FileUp } from "@lucide/svelte";
  import SlideOver from "../marketing/SlideOver.svelte";
  import Banner from "../ui/Banner.svelte";
  import Button from "../ui/Button.svelte";
  import Field from "../ui/Field.svelte";
  import {
    ACCEPT_ATTRIBUTE,
    ALLOWED_TYPES_LABEL,
    DOCUMENT_CATEGORIES,
    DOCUMENT_STATUSES,
    fileProblem,
    formatFileSize,
    saveDocument,
    validateDocumentDraft,
  } from "../../../lib/dashboard/fundraisingDocuments";

  export let supabase;
  export let open = false;
  export let doc = null; // the row being edited; null to add
  export let onClose = () => {};
  export let onSaved = () => {}; // (row) => void

  let draftTitle = "";
  let draftCategory = "other";
  let draftFiscalYear = "";
  let draftDescription = "";
  let draftStatus = "current";
  let draftSource = "file"; // keep | file | link
  let draftUrl = "";
  let draftFile = null;
  let fileInput;
  let errors = {};
  let errorMessage = "";
  let isSaving = false;
  let lastKey = "";

  $: isEditing = Boolean(doc?.id);
  $: key = open ? doc?.id || "new" : "";
  $: if (key !== lastKey) {
    lastKey = key;
    if (key) reset();
  }
  $: storedKind = doc?.storage_path ? "file" : doc?.external_url ? "link" : "";
  $: sourceOptions = isEditing
    ? [
        { id: "keep", label: storedKind === "file" ? "Keep file" : "Keep link" },
        { id: "file", label: "New file" },
        { id: "link", label: "New link" },
      ]
    : [
        { id: "file", label: "Upload a file" },
        { id: "link", label: "Paste a link" },
      ];

  function reset() {
    draftTitle = doc?.title || "";
    draftCategory = doc?.category || "other";
    draftFiscalYear = doc?.fiscal_year || "";
    draftDescription = doc?.description || "";
    draftStatus = doc?.status || "current";
    draftSource = doc?.id ? "keep" : "file";
    draftUrl = "";
    draftFile = null;
    if (fileInput) fileInput.value = "";
    errors = {};
    errorMessage = "";
    isSaving = false;
  }

  function chooseSource(id) {
    draftSource = id;
    errors = {};
    if (id === "link" && !draftUrl && doc?.external_url) draftUrl = doc.external_url;
  }

  function handleFileChange(event) {
    draftFile = event.currentTarget.files?.[0] || null;
    const problem = draftFile ? fileProblem(draftFile) : "";
    errors = { ...errors, file: problem || undefined };
  }

  function requestClose() {
    if (isSaving) return;
    onClose();
  }

  async function handleSave(event) {
    event?.preventDefault();
    if (isSaving) return;

    const found = validateDocumentDraft({
      title: draftTitle,
      source: draftSource,
      url: draftUrl,
      file: draftFile,
      keepSource: draftSource === "keep",
    });
    errors = found;
    errorMessage = "";
    if (Object.keys(found).length) return;

    isSaving = true;
    const fields = {
      title: draftTitle.trim(),
      category: draftCategory,
      fiscal_year: draftFiscalYear.trim() || null,
      description: draftDescription.trim() || null,
      status: draftStatus,
    };
    const source =
      draftSource === "file"
        ? { kind: "file", file: draftFile }
        : draftSource === "link"
          ? { kind: "link", url: draftUrl }
          : null;

    const result = await saveDocument(supabase, { id: doc?.id || null, fields, source });
    isSaving = false;

    if (result.error) {
      if (result.stage === "upload") {
        errorMessage = `The file did not upload, so nothing was saved. ${result.error.message || ""}`.trim();
      } else if (result.orphanedPath) {
        errorMessage = `The file uploaded but the document did not save, so it is not in the list. Try again. An admin can clear the unused upload later. ${result.error.message || ""}`.trim();
      } else {
        errorMessage = `The document did not save. ${result.error.message || ""}`.trim();
      }
      return;
    }

    onSaved(result.data);
  }
</script>

<SlideOver
  {open}
  title={isEditing ? "Edit document" : "Add document"}
  eyebrow="Grant documents"
  closeLabel="Close document form"
  closeDisabled={isSaving}
  onClose={requestClose}
>
  <form class="space-y-4 px-5 py-5" onsubmit={handleSave} novalidate>
    {#if errorMessage}
      <Banner tone="error" message={errorMessage} />
    {/if}

    <Field label="Title" id="grant-doc-title" required error={errors.title} hint="What a funder would call it, for example 2025 Form 990.">
      <input
        id="grant-doc-title"
        type="text"
        class="input"
        bind:value={draftTitle}
        disabled={isSaving}
        oninput={() => (errors = { ...errors, title: undefined })}
      />
    </Field>

    <div class="grid gap-3 sm:grid-cols-2">
      <Field label="Category" id="grant-doc-category">
        <select id="grant-doc-category" class="select" bind:value={draftCategory} disabled={isSaving}>
          {#each DOCUMENT_CATEGORIES as category (category.id)}
            <option value={category.id}>{category.label}</option>
          {/each}
        </select>
      </Field>
      <Field label="Fiscal year" id="grant-doc-year" hint="Optional, for example FY2025.">
        <input id="grant-doc-year" type="text" class="input" bind:value={draftFiscalYear} disabled={isSaving} />
      </Field>
    </div>

    <Field label="Description" id="grant-doc-description" hint="One or two sentences: what it is and when to send it.">
      <textarea id="grant-doc-description" class="textarea" rows="3" bind:value={draftDescription} disabled={isSaving}></textarea>
    </Field>

    <Field label="Status" id="grant-doc-status">
      <select id="grant-doc-status" class="select" bind:value={draftStatus} disabled={isSaving}>
        {#each DOCUMENT_STATUSES as status (status.id)}
          <option value={status.id}>{status.label}</option>
        {/each}
      </select>
    </Field>

    <fieldset class="space-y-3">
      <legend class="text-sm font-semibold text-ink">Source</legend>
      {#if isEditing && storedKind}
        <p class="text-xs text-ink/55">
          {#if storedKind === "file"}
            Now: {doc.file_name || "Uploaded file"}{doc.size_bytes ? `, ${formatFileSize(doc.size_bytes)}` : ""}.
          {:else}
            Now: a link to {doc.external_url}.
          {/if}
        </p>
      {/if}
      <div class="flex gap-1 rounded-control border border-ink/10 bg-ink/[0.04] p-1" role="group" aria-label="Document source">
        {#each sourceOptions as option (option.id)}
          <button
            type="button"
            class="inline-flex min-h-11 flex-1 items-center justify-center rounded-[6px] px-2 text-sm font-semibold transition-colors {draftSource === option.id ? 'bg-white text-ink shadow-card' : 'text-ink/55 hover:text-ink'}"
            aria-pressed={draftSource === option.id}
            disabled={isSaving}
            onclick={() => chooseSource(option.id)}
          >
            {option.label}
          </button>
        {/each}
      </div>
      {#if errors.source}
        <p class="text-xs font-medium text-red-700" role="alert">{errors.source}</p>
      {/if}

      {#if draftSource === "file"}
        <Field
          label="File"
          id="grant-doc-file"
          error={errors.file}
          hint={`${ALLOWED_TYPES_LABEL}. Up to 25 MB.`}
        >
          <input
            bind:this={fileInput}
            id="grant-doc-file"
            type="file"
            accept={ACCEPT_ATTRIBUTE}
            class="sr-only"
            onchange={handleFileChange}
          />
          <div class="flex flex-wrap items-center gap-3">
            <Button icon={FileUp} disabled={isSaving} onclick={() => fileInput?.click()}>
              {draftFile ? "Choose another file" : "Choose file"}
            </Button>
            {#if draftFile}
              <span class="min-w-0 break-all text-sm text-ink/70">
                {draftFile.name}, {formatFileSize(draftFile.size)}
              </span>
            {/if}
          </div>
        </Field>
      {:else if draftSource === "link"}
        <Field
          label="Link"
          id="grant-doc-url"
          error={errors.url}
          hint="A full https:// link, for example to a Google Sheet. Check that board members can open it."
        >
          <input
            id="grant-doc-url"
            type="url"
            inputmode="url"
            class="input"
            placeholder="https://"
            bind:value={draftUrl}
            disabled={isSaving}
            oninput={() => (errors = { ...errors, url: undefined })}
          />
        </Field>
      {/if}
    </fieldset>

    <div class="grid grid-cols-2 gap-2 border-t border-ink/8 pt-4">
      <Button variant="secondary" class="w-full" disabled={isSaving} onclick={requestClose}>Cancel</Button>
      <Button type="submit" variant="primary" class="w-full" loading={isSaving}>
        {isSaving ? "Saving" : isEditing ? "Save changes" : "Add document"}
      </Button>
    </div>
  </form>
</SlideOver>
