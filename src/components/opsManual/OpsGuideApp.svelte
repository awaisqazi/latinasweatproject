<!--
  /operations: the studio operations manual as one readable page.

  Contract: src/lib/opsManual/README.md. The page ships empty; every word of
  the manual arrives from fetchManual() (or, under astro dev with ?local=1,
  from the gitignored working copy through the local driver).

  Anchors: #<section id>, #<tasks block id>, #<section id>-<heading slug>.
  The content loads after the page, so the app scrolls to location.hash once
  it has rendered. Contents: a disclosure on phones, a sticky index from
  960 px with the section being read marked in yellow. Runs of Maintenance
  room lists go two columns from 1280 px (Blocks.svelte, .ops-rooms).
-->
<script>
  import { onMount, tick } from "svelte";
  import "./ops.css";
  import Text from "./Text.svelte";
  import Blocks from "./Blocks.svelte";
  import { fetchManual } from "../../lib/opsManual/remote.js";
  import { safeUrl } from "../../lib/opsManual/text.js";
  import { arr, str, slugify } from "./format.js";

  /** loading | ready | fail */
  let phase = $state("loading");
  let reason = $state("");
  let manual = $state(null);
  let reading = $state("");
  let tocOpen = $state(false);

  const title = $derived(str(manual?.title) || "Studio operations manual");
  const docUrl = $derived(typeof manual?.docUrl === "string" ? safeUrl(manual.docUrl) : null);
  const notice = $derived(str(manual?.notice));

  // Sections with heading anchors worked out once, unique across the page.
  const sections = $derived.by(() => {
    const used = new Set();
    const out = [];
    const list = arr(manual?.sections).filter((s) => str(s?.id) && str(s?.title));
    for (const s of list) used.add(s.id);
    for (const s of list) for (const b of arr(s.blocks)) if (b?.type === "tasks" && str(b.id)) used.add(b.id);
    for (const s of list) {
      const blocks = arr(s.blocks).map((b) => {
        if (b?.type !== "heading" || !str(b.text)) return b;
        const base = `${s.id}-${slugify(b.text) || "part"}`;
        let anchor = base;
        for (let n = 2; used.has(anchor); n++) anchor = `${base}-${n}`;
        used.add(anchor);
        return { ...b, anchor };
      });
      out.push({ id: s.id, title: s.title, audience: str(s.audience), blocks });
    }
    return out;
  });

  function decode(h) {
    try {
      return decodeURIComponent(h);
    } catch {
      return h;
    }
  }

  async function load() {
    phase = "loading";
    const res = await fetchManual();
    if (!res.ok) {
      reason = res.reason;
      phase = "fail";
      return;
    }
    manual = res.content && typeof res.content === "object" ? res.content : {};
    phase = "ready";
    await tick();
    const hash = decode(location.hash.replace(/^#/, ""));
    if (hash) document.getElementById(hash)?.scrollIntoView({ block: "start" });
  }

  onMount(() => {
    load();
  });

  // Which section is being read, for the index.
  $effect(() => {
    if (phase !== "ready" || !sections.length || !("IntersectionObserver" in window)) return;
    const seen = new Map();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) seen.set(e.target.id, e.isIntersecting);
        const first = sections.find((s) => seen.get(s.id));
        if (first) reading = first.id;
      },
      { rootMargin: "-10% 0px -70% 0px" },
    );
    const els = [...document.querySelectorAll(".ops-sec")];
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  });

  function closeToc() {
    tocOpen = false;
  }
</script>

{#snippet contents(onpick)}
  <ol class="ops-toc__list">
    {#each sections as s (s.id)}
      <li>
        <a href={"#" + s.id} aria-current={reading === s.id ? "location" : undefined} onclick={onpick}>
          <span class="ops-toc__title">{s.title}</span>
          {#if s.audience}<span class="ops-toc__aud">{s.audience}</span>{/if}
        </a>
      </li>
    {/each}
  </ol>
{/snippet}

<div class="ops ops-guide">
  {#if phase === "loading"}
    <p class="ops-boot" role="status">Opening the operations manual…</p>
  {:else if phase === "fail"}
    <div class="ops-boot ops-boot--fail" role="alert">
      <img class="ops-logo" src="/images/lsp-studio-logo.png" width="88" height="88" alt="The Latina Sweat Project" />
      {#if reason === "no-manual"}
        <p>The manual is not published yet.</p>
      {:else}
        <p>
          {reason === "config" ? "The manual can't be loaded on this site right now." : "Can't reach the manual right now. Check the signal and try again."}
        </p>
        <button type="button" class="ops-btn" onclick={load}>Try again</button>
      {/if}
    </div>
  {:else}
    <header class="ops-head">
      <img class="ops-logo" src="/images/lsp-studio-logo.png" width="88" height="88" alt="The Latina Sweat Project" />
      <h1 class="ops-h1">{title}</h1>
      <p class="ops-intro">For the coordinators, leads and volunteers who run shifts at the studio.</p>
      <div class="ops-actions ops-noprint">
        <a class="ops-btn" href="/checklist/">Start a shift checklist</a>
        <p class="ops-actions__more">
          {#if docUrl}<a class="ops-go" href={docUrl} target="_blank" rel="noopener">Open the Google Doc</a>{/if}
          <button type="button" class="ops-textbtn" onclick={() => window.print()}>Print</button>
        </p>
      </div>
      <p class="ops-intro ops-head__assigned ops-noprint">Today's assigned tasks are on the <a class="ops-inl" href="/checklist/">shift checklist</a>.</p>
      {#if notice}<p class="ops-notice"><Text text={notice} /></p>{/if}
    </header>

    {#if sections.length}
      <details class="ops-toc ops-toc--phone ops-noprint" bind:open={tocOpen}>
        <summary>
          <span>Contents</span>
          <svg viewBox="0 0 22 22" aria-hidden="true"><path class="ops-plus__v" d="M11 4v14" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none" /><path d="M4 11h14" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none" /></svg>
        </summary>
        <nav aria-label="Contents">{@render contents(closeToc)}</nav>
      </details>

      <div class="ops-guide__wrap">
        <nav class="ops-toc ops-toc--side ops-noprint" aria-labelledby="ops-toc-h">
          <h2 class="ops-toc__h" id="ops-toc-h">Contents</h2>
          {@render contents(undefined)}
        </nav>

        <main class="ops-guide__text">
          {#each sections as s (s.id)}
            <section class="ops-sec ops-anchor" id={s.id} aria-labelledby={s.id + "-title"}>
              <h2 class="ops-h2" id={s.id + "-title"}>{s.title}</h2>
              {#if s.audience}<p class="ops-aud">{s.audience}</p>{/if}
              <Blocks blocks={s.blocks} />
            </section>
          {/each}
          <p class="ops-foot ops-noprint">
            <a class="ops-go" href="/checklist/">Start a shift checklist</a>
          </p>
        </main>
      </div>
    {:else}
      <p class="ops-muted ops-empty">There is nothing in the manual yet.</p>
    {/if}
  {/if}
</div>
