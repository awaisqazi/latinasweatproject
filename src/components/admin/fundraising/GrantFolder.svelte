<script>
  // A grant's shared Google Drive folder, in the prospect drawer. The Google
  // Script makes it (scripts/google/grant-folders/); this shows the links, the
  // wait and any problem, and can ask for a folder before a grant is Viable.
  // Hidden until the database has the table.
  import { FolderOpen, FolderPlus, RotateCw } from "@lucide/svelte";
  import Banner from "../ui/Banner.svelte";
  import Button from "../ui/Button.svelte";
  import { folderFiles, loadGrantFolder, requestGrantFolder } from "../../../lib/dashboard/fundraisingDates";

  let { supabase, prospectId, stage } = $props();

  // Button.svelte cannot open a new tab, so these are plain links in its style.
  const linkClass =
    "inline-flex min-h-9 items-center gap-1.5 rounded-control border px-3 text-sm font-semibold text-ink shadow-card transition-colors duration-150";

  let folder = $state(null);
  let known = $state(false);
  let asking = $state(false);
  let errorMessage = $state("");
  let files = $derived(folderFiles(folder));

  // A move to Viable asks for a folder in the database, so look again then.
  $effect(() => {
    stage;
    load(prospectId);
  });

  async function load(id) {
    if (!supabase || !id) return;
    const result = await loadGrantFolder(supabase, id);
    if (id !== prospectId) return;
    known = !result.missing && !result.error;
    folder = result.data;
    errorMessage = "";
  }

  async function ask() {
    if (asking) return;
    asking = true;
    errorMessage = "";
    const { error } = await requestGrantFolder(supabase, prospectId);
    if (error) errorMessage = "The folder could not be requested. Try again.";
    else await load(prospectId);
    asking = false;
  }
</script>

{#if known}
  <section class="mt-5 rounded-control border border-ink/8 bg-white p-4" aria-labelledby={`grant-folder-${prospectId}`}>
    <h4 id={`grant-folder-${prospectId}`} class="font-bold text-ink">Shared folder</h4>
    {#if folder?.status === "ready"}
      <div class="mt-3 flex flex-wrap gap-2">
        <a class="{linkClass} border-transparent bg-brand hover:bg-brand-strong" href={folder.folder_url} target="_blank" rel="noreferrer">
          <FolderOpen class="h-4 w-4 shrink-0" aria-hidden="true" />
          Open the folder
        </a>
        {#each files as file (file.url)}
          <a class="{linkClass} border-ink/14 bg-white hover:border-ink/30 hover:bg-ink/[0.03]" href={file.url} target="_blank" rel="noreferrer">{file.name}</a>
        {/each}
      </div>
      <p class="mt-3 text-sm leading-6 text-ink/60">
        Steps ticked in the folder's checklist show here too, usually within ten minutes.
      </p>
    {:else if folder?.status === "error"}
      <Banner tone="error" message={`The folder was not made: ${folder.error || "unknown problem"}`} class="mt-3" />
      <Button size="sm" icon={RotateCw} class="mt-3" loading={asking} onclick={ask}>Try again</Button>
    {:else if folder}
      <p class="mt-2 text-sm leading-6 text-ink/70">
        On its way: a draft, a budget and a checklist, usually within ten minutes. Close and reopen this grant to see it.
      </p>
    {:else}
      <p class="mt-2 text-sm leading-6 text-ink/70">
        A folder with a draft, a budget and a checklist is made when a grant becomes Viable. You can also ask for one now.
      </p>
      <Button size="sm" icon={FolderPlus} class="mt-3" loading={asking} onclick={ask}>Make the folder</Button>
    {/if}
    {#if errorMessage}
      <Banner tone="error" message={errorMessage} class="mt-3" />
    {/if}
  </section>
{/if}
