<script>
  // Fundraising > Grants > Documents: the standing documents grant
  // applications ask for, grouped by category. Everyone with the fundraising
  // module can add, edit, archive and restore; only a superuser sees Delete
  // (the database refuses anyone else without an error).
  import { Archive, ArchiveRestore, Download, ExternalLink, FileText, Link2, PencilLine, Plus, Trash2 } from "@lucide/svelte";
  import { onMount } from "svelte";
  import { isSuperuser } from "../../../lib/dashboard/roles";
  import Badge from "../ui/Badge.svelte";
  import Banner from "../ui/Banner.svelte";
  import Button from "../ui/Button.svelte";
  import ConfirmDialog from "../ui/ConfirmDialog.svelte";
  import EmptyState from "../ui/EmptyState.svelte";
  import Panel from "../ui/Panel.svelte";
  import SkeletonRow from "../ui/SkeletonRow.svelte";
  import GrantDocumentDialog from "./GrantDocumentDialog.svelte";
  import {
    countArchived,
    createDocumentSignedUrl,
    deleteDocument,
    formatFileSize,
    groupDocuments,
    loadDocuments,
    setDocumentStatus,
  } from "../../../lib/dashboard/fundraisingDocuments";

  export let supabase;
  export let currentUserRole = "member";

  const dateFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });
  const linkButtonClass =
    "inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-control border border-ink/14 bg-white px-3 text-sm font-semibold text-ink shadow-card transition-colors duration-150 hover:border-ink/30 hover:bg-ink/[0.03] md:min-h-9 md:flex-none";
  const actionClass = "min-h-11 flex-1 md:min-h-9 md:flex-none";

  let documents = [];
  let isLoading = true;
  let hasLoaded = false;
  let loadError = "";
  let actionError = "";
  let actionWarning = "";
  let successMessage = "";
  let showArchived = false;
  let dialogOpen = false;
  let editingDoc = null;
  let busyId = "";
  let openingId = "";
  let openErrors = {};
  let deleteTarget = null;
  let isDeleting = false;

  $: canDelete = isSuperuser(currentUserRole);
  $: groups = groupDocuments(documents, { showArchived });
  $: archivedCount = countArchived(documents);

  onMount(() => {
    load();
  });

  async function load() {
    if (!supabase) return;
    isLoading = true;
    loadError = "";
    const { data, error } = await loadDocuments(supabase);
    if (error) loadError = `Could not load the documents. ${error.message || ""}`.trim();
    else documents = data || [];
    isLoading = false;
    hasLoaded = true;
  }

  function clearMessages() {
    actionError = "";
    actionWarning = "";
    successMessage = "";
  }

  function replaceDocument(row) {
    let found = false;
    documents = documents.map((doc) => {
      if (doc.id !== row.id) return doc;
      found = true;
      return row;
    });
    if (!found) documents = [...documents, row];
  }

  function formatUpdated(value) {
    if (!value) return "";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "" : dateFormat.format(date);
  }

  function openAdd() {
    clearMessages();
    editingDoc = null;
    dialogOpen = true;
  }

  function openEdit(doc) {
    clearMessages();
    editingDoc = doc;
    dialogOpen = true;
  }

  function handleSaved(row) {
    const wasEditing = Boolean(editingDoc);
    replaceDocument(row);
    dialogOpen = false;
    successMessage = wasEditing ? `Saved ${row.title}.` : `Added ${row.title}.`;
  }

  async function openFile(doc) {
    openErrors = { ...openErrors, [doc.id]: "" };
    openingId = doc.id;
    const { data, error } = await createDocumentSignedUrl(supabase, doc);
    openingId = "";
    if (error || !data?.signedUrl) {
      openErrors = {
        ...openErrors,
        [doc.id]: `Could not open this file. ${error?.message || "Try again."}`.trim(),
      };
      return;
    }
    // The signed link is served as a download, so the browser saves the file
    // and stays on this page. No new tab: one opened for a download is left
    // blank.
    window.location.assign(data.signedUrl);
  }

  async function changeStatus(doc, status) {
    clearMessages();
    busyId = doc.id;
    const { data, error } = await setDocumentStatus(supabase, doc.id, status);
    busyId = "";
    if (error) {
      actionError = `Could not update ${doc.title}. ${error.message || ""}`.trim();
      return;
    }
    replaceDocument(data);
    successMessage =
      status === "archived"
        ? `Archived ${doc.title}.`
        : `Restored ${doc.title} as Needs review. Edit it to mark it current.`;
  }

  async function confirmDelete() {
    if (!deleteTarget || isDeleting) return;
    clearMessages();
    isDeleting = true;
    const target = deleteTarget;
    const { error, fileError } = await deleteDocument(supabase, target);
    isDeleting = false;
    deleteTarget = null;
    if (error) {
      actionError = `Could not delete ${target.title}. ${error.message || ""}`.trim();
      return;
    }
    documents = documents.filter((doc) => doc.id !== target.id);
    if (fileError) {
      actionWarning = `Deleted ${target.title}, but its stored file could not be removed. ${fileError.message || ""}`.trim();
    } else {
      successMessage = `Deleted ${target.title}.`;
    }
  }
</script>

<Panel title="Documents" id="fundraising-grant-documents-title" loading={isLoading && hasLoaded}>
  <svelte:fragment slot="actions">
    <Button variant="primary" size="sm" icon={Plus} onclick={openAdd}>Add document</Button>
  </svelte:fragment>

  <p class="-mt-2 mb-4 text-sm leading-6 text-ink/60">
    These are the documents funders ask for most. Check the status before sending anything marked Needs review.
  </p>

  <div class="space-y-3 {loadError || actionError || actionWarning || successMessage ? 'mb-4' : ''}">
    {#if loadError}
      <Banner tone="error" message={loadError} onRetry={load} />
    {/if}
    {#if actionError}
      <Banner tone="error" message={actionError} onDismiss={() => (actionError = "")} />
    {/if}
    {#if actionWarning}
      <Banner tone="warning" message={actionWarning} onDismiss={() => (actionWarning = "")} />
    {/if}
    {#if successMessage}
      <Banner tone="success" message={successMessage} onDismiss={() => (successMessage = "")} />
    {/if}
  </div>

  {#if archivedCount}
    <label class="mb-4 mt-1 flex items-center gap-3 text-sm">
      <input
        type="checkbox"
        class="h-4 w-4 rounded border-ink/20 text-accent focus:ring-accent"
        bind:checked={showArchived}
      />
      <span class="font-semibold text-ink">Show archived ({archivedCount})</span>
    </label>
  {/if}

  {#if isLoading && !hasLoaded}
    <div class="rounded-card border border-ink/8">
      {#each Array(4) as _, i (i)}
        <SkeletonRow columns={3} />
      {/each}
    </div>
  {:else if !documents.length && !loadError}
    <EmptyState
      icon={FileText}
      title="No documents yet"
      message="Add the documents grant applications ask for, like the IRS determination letter, the latest Form 990, budgets, the board list and policies."
    >
      <svelte:fragment slot="actions">
        <Button variant="primary" icon={Plus} onclick={openAdd}>Add document</Button>
      </svelte:fragment>
    </EmptyState>
  {:else if documents.length && !groups.length}
    <p class="text-sm text-ink/60">Every document is archived. Turn on Show archived to see them.</p>
  {:else}
    <div class="space-y-5">
      {#each groups as group (group.id)}
        <section aria-labelledby="grant-docs-{group.id}">
          <h4 id="grant-docs-{group.id}" class="mb-2 text-xs font-bold uppercase tracking-[0.14em] text-ink/50">
            {group.label}
          </h4>
          <ul class="divide-y divide-ink/8 rounded-card border border-ink/8">
            {#each group.documents as doc (doc.id)}
              <li class="flex flex-col gap-3 px-4 py-3.5 md:flex-row md:items-start md:justify-between md:gap-4 {doc.status === 'archived' ? 'bg-ink/[0.02]' : 'bg-white'}">
                <div class="min-w-0 flex-1">
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="break-words font-bold leading-snug text-ink {doc.status === 'archived' ? 'text-ink/55' : ''}">{doc.title}</span>
                    {#if doc.status === "needs_review"}
                      <Badge tone="amber" size="xs">Needs review</Badge>
                    {:else if doc.status === "archived"}
                      <Badge tone="neutral" size="xs">Archived</Badge>
                    {/if}
                  </div>
                  {#if doc.description}
                    <p class="mt-1 text-sm leading-6 text-ink/70">{doc.description}</p>
                  {/if}
                  <p class="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink/55">
                    {#if doc.fiscal_year}
                      <span>{doc.fiscal_year}</span>
                    {/if}
                    {#if doc.storage_path}
                      <span class="inline-flex items-center gap-1">
                        <FileText class="h-3.5 w-3.5" aria-hidden="true" />
                        File{doc.size_bytes !== null && doc.size_bytes !== undefined ? `, ${formatFileSize(doc.size_bytes)}` : ""}
                      </span>
                    {:else if doc.external_url}
                      <span class="inline-flex items-center gap-1">
                        <Link2 class="h-3.5 w-3.5" aria-hidden="true" />
                        Link
                      </span>
                    {/if}
                    {#if formatUpdated(doc.updated_at)}
                      <span>Updated {formatUpdated(doc.updated_at)}</span>
                    {/if}
                  </p>
                  {#if openErrors[doc.id]}
                    <p class="mt-1.5 text-xs font-medium text-red-700" role="alert">{openErrors[doc.id]}</p>
                  {/if}
                </div>

                <div class="flex flex-wrap gap-2 md:shrink-0 md:flex-nowrap md:justify-end">
                  {#if doc.storage_path}
                    <Button size="sm" icon={Download} class={actionClass} loading={openingId === doc.id} onclick={() => openFile(doc)}>Download</Button>
                  {:else if doc.external_url}
                    <a href={doc.external_url} target="_blank" rel="noopener noreferrer" class={linkButtonClass}>
                      <ExternalLink class="h-4 w-4 shrink-0" aria-hidden="true" />
                      Open
                    </a>
                  {/if}
                  <Button size="sm" icon={PencilLine} class={actionClass} disabled={busyId === doc.id} onclick={() => openEdit(doc)}>Edit</Button>
                  {#if doc.status === "archived"}
                    <Button size="sm" icon={ArchiveRestore} class={actionClass} loading={busyId === doc.id} onclick={() => changeStatus(doc, "needs_review")}>Restore</Button>
                  {:else}
                    <Button size="sm" icon={Archive} class={actionClass} loading={busyId === doc.id} onclick={() => changeStatus(doc, "archived")}>Archive</Button>
                  {/if}
                  {#if canDelete}
                    <Button size="sm" variant="danger" icon={Trash2} class={actionClass} disabled={busyId === doc.id} onclick={() => (deleteTarget = doc)}>Delete</Button>
                  {/if}
                </div>
              </li>
            {/each}
          </ul>
        </section>
      {/each}
    </div>
  {/if}
</Panel>

<GrantDocumentDialog
  {supabase}
  open={dialogOpen}
  doc={editingDoc}
  onClose={() => (dialogOpen = false)}
  onSaved={handleSaved}
/>

<ConfirmDialog
  open={Boolean(deleteTarget)}
  title="Delete this document?"
  message={deleteTarget
    ? `This removes ${deleteTarget.title}${deleteTarget.storage_path ? " and its stored file" : ""} for everyone. It cannot be undone. To keep it out of the list without losing it, archive it instead.`
    : ""}
  confirmLabel="Delete document"
  tone="danger"
  busy={isDeleting}
  onCancel={() => (deleteTarget = null)}
  onConfirm={confirmDelete}
/>
