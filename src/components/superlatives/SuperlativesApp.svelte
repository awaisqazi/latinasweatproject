<!--
  /superlatives: pick your own name, fill in the lines, send.

  Look: a yearbook. Gold cloth cover, white page, and every name you pick is
  written on its line in ballpoint blue. Contract: design.md.

  The draft, the ballot token and whether it was sent stay in localStorage, so
  the same phone can come back and change its picks. Dev only, no Supabase:
  ?demo=1, ?demo=closed, ?demo=fail, ?demo=taken.
-->
<script>
  import { onMount, tick } from "svelte";
  import { superlativeGroups, superlatives } from "../../data/superlatives.js";
  import { cleanPicks, findPeople, newToken, nextOpenKey } from "../../lib/superlatives/superlatives.js";
  import { supabase } from "../../lib/supabaseClient.js";

  const STORE = "lsp_superlatives";
  const ME = "me";
  const keys = superlatives.map((item) => item.key);
  const demo = import.meta.env.DEV ? new URLSearchParams(location.search).get("demo") : null;

  /** loading | failed | closed | open | sent */
  let phase = $state("loading");
  let people = $state([]);
  let me = $state("");
  let picks = $state({});
  let token = "";
  let wasSent = $state(false);
  let isOpen = $state(true);
  let sending = $state(false);
  let problem = $state("");

  // The name picker. `line` is a superlative key, or ME for your own name.
  let line = $state(null);
  let query = $state("");
  let writing = $state("");
  let advance = false;
  let sheet = $state(null);
  let search = $state(null);
  let title = $state(null);
  let list = $state(null);

  const names = $derived(new Map(people.map((person) => [person.id, person.name])));
  const filled = $derived(keys.filter((key) => picks[key]).length);
  const found = $derived(findPeople(people, query));
  const item = $derived(superlatives.find((entry) => entry.key === line));
  const current = $derived(writing || (line === ME ? me : picks[line]) || "");
  const firstName = $derived((names.get(me) || "").split(" ")[0]);

  function remember() {
    if (demo) return;
    try {
      localStorage.setItem(STORE, JSON.stringify({ token, me, picks, sent: wasSent }));
    } catch {
      // Private browsing: the page still works, it just forgets.
    }
  }

  async function load() {
    phase = "loading";
    problem = "";
    let page = null;
    if (demo) {
      const sample = "Ana Prueba,Bea Muestra,Carmen Ejemplo-Largo de la Página,Dani Peña,Elsa Test,Flor Demo,Gael Sample,Inés Modelo,JT,Lola Ensayo,Marta Prueba,Nico Muestra,Olga Ejemplo,Paz Demo";
      page = demo === "fail" ? null : {
        open: demo !== "closed",
        people: sample.split(",").map((name, index) => ({ id: `demo-${index}`, name })),
      };
    } else if (supabase) {
      try {
        const { data, error } = await supabase.rpc("superlatives_open_page");
        if (!error) page = data;
      } catch {
        page = null;
      }
    }
    if (!page?.people?.length) {
      phase = "failed";
      return;
    }

    people = page.people;
    isOpen = page.open === true;
    let saved = {};
    try {
      saved = (!demo && JSON.parse(localStorage.getItem(STORE))) || {};
    } catch {
      saved = {};
    }
    token = /^[0-9a-f]{64}$/.test(saved.token) ? saved.token : newToken();
    me = people.some((person) => person.id === saved.me) ? saved.me : "";
    picks = cleanPicks(saved.picks, keys, people);
    wasSent = Boolean(saved.sent && me);
    phase = wasSent ? "sent" : isOpen ? "open" : "closed";
  }

  onMount(load);

  function touch() {
    return window.matchMedia("(pointer: coarse)").matches;
  }
  function calm() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  async function openLine(key, { keepGoing = false } = {}) {
    if (key === ME && wasSent) return;
    line = key;
    advance = keepGoing;
    query = "";
    writing = "";
    problem = "";
    await tick();
    if (!sheet.open) sheet.showModal();
    document.documentElement.style.overflow = "hidden";
    list.scrollTop = 0;
    // On a phone the keyboard would cover the names, so wait for a tap there
    // and start on the question instead of on "Close".
    (touch() ? title : search).focus();
  }

  function closeSheet() {
    sheet.close();
    settle();
  }

  // The close event (Escape, Android's back) can arrive late, after another
  // line was opened, so it only counts while the sheet is really closed.
  function onSheetClosed() {
    if (line && !sheet.open) settle();
  }

  function settle() {
    document.documentElement.style.overflow = "";
    const key = line;
    line = null;
    writing = "";
    tick().then(() => {
      const button = document.getElementById(`line-${key}`);
      if (!button) return;
      button.focus({ preventScroll: true });
      // After filling in several lines in a row, land on the last one.
      const { top, bottom } = button.getBoundingClientRect();
      if (top < 80 || bottom > innerHeight - 90) button.scrollIntoView({ block: "center" });
    });
  }

  function moveOn() {
    const next = advance ? nextOpenKey(keys, picks, line) : null;
    if (!next) return closeSheet();
    line = next;
    query = "";
    writing = "";
    list.scrollTop = 0;
    if (!touch()) search.focus();
  }

  function choose(id) {
    if (writing) return;
    writing = id;
    const key = line;
    if (key === ME) me = id;
    else picks = { ...picks, [key]: id };
    remember();
    // Long enough to see the name land on the line.
    setTimeout(() => line === key && moveOn(), calm() ? 250 : 620);
  }

  function skip() {
    const start = keys.indexOf(line);
    const next = keys.slice(start + 1).find((key) => !picks[key]);
    if (!next) return closeSheet();
    line = next;
    query = "";
    list.scrollTop = 0;
  }

  function erase() {
    const { [line]: gone, ...rest } = picks;
    picks = rest;
    remember();
    closeSheet();
  }

  function onSearchKey(event) {
    if (event.key === "Enter" && query.trim() && found.length) {
      event.preventDefault();
      choose(found[0].id);
    }
  }

  async function send() {
    problem = "";
    if (!me) return openLine(ME);
    if (!filled) {
      problem = "Fill in at least one line first.";
      return;
    }
    sending = true;
    let result = null;
    if (demo) {
      await new Promise((resolve) => setTimeout(resolve, 500));
      result = demo === "taken" ? { ok: false, reason: "already-sent" } : { ok: true };
    } else {
      try {
        const { data, error } = await supabase.rpc("superlatives_submit", {
          p_nominator: me,
          p_token: token,
          p_picks: $state.snapshot(picks),
        });
        if (!error) result = data;
      } catch {
        result = null;
      }
    }
    sending = false;

    if (result?.ok) {
      wasSent = true;
      phase = "sent";
      remember();
      window.scrollTo({ top: 0, behavior: calm() ? "auto" : "smooth" });
    } else if (result?.reason === "closed") {
      isOpen = false;
      phase = "closed";
      window.scrollTo({ top: 0 });
    } else if (result?.reason === "already-sent") {
      problem = `Nominations for ${names.get(me)} were already sent from another phone or computer. Change them there, or email collab@latinasweatproject.com and we'll clear them so you can send again.`;
    } else if (result) {
      problem = "Our list of instructors just changed. Reload the page, check your picks and send again.";
    } else {
      problem = "That didn't send. Check your connection and try again. Your picks are saved on this device.";
    }
  }

  function startOver() {
    token = newToken();
    me = "";
    picks = {};
    wasSent = false;
    remember();
    load();
  }
</script>

{#snippet signature(id, fresh = false)}
  {#if id}
    <span class="ink" class:fresh>{names.get(id)}</span>
  {/if}
{/snippet}

<div class="book">
  <header class="cover">
    <div class="wrap">
      <img class="mark" src="/images/superlatives/lsp-mark.png" alt="The Latina Sweat Project" width="61" height="52" />
      {#if phase === "sent"}
        <h1>Sent. Thank you, {firstName}!</h1>
        <p class="intro">
          You filled in {filled} of {keys.length}.
          {isOpen ? "You can change your picks from this device until we close nominations." : "Nominations are closed now. See you at team bonding day on January 9."}
        </p>
        <div class="after">
          {#if isOpen}
            <button class="solid" type="button" onclick={() => (phase = "open")}>Change my picks</button>
            <button class="plain" type="button" onclick={startOver}>Someone else is using this device</button>
          {/if}
        </div>
      {:else if phase === "closed"}
        <h1>Nominations are closed</h1>
        <p class="intro">Thank you to everyone who sent theirs in. See you at team bonding day on January 9.</p>
      {:else if phase === "failed"}
        <h1>Instructor superlatives</h1>
        <p class="intro" role="alert">The page couldn't load our list of instructors. Check your connection and try again.</p>
        <div class="after"><button class="solid" type="button" onclick={load}>Try again</button></div>
      {:else}
        <h1>Instructor superlatives</h1>
        <p class="intro">
          Nominate the instructor who fits each line, for our team bonding day on Saturday, January 9 at 12:30 pm. Leave a line blank if nobody comes to mind.
        </p>
        {#if phase === "loading"}
          <p class="intro" role="status">Getting the list of instructors…</p>
        {:else}
          <button id="line-me" class="line own" type="button" disabled={wasSent} onclick={() => openLine(ME)}>
            <span class="words">Your name</span>
            <span class="rule">
              {@render signature(me)}
              {#if !me}<span class="hint">Find your name</span>{/if}
            </span>
          </button>
          <p class="private">
            The people planning the day see the totals and who has sent theirs in. They don't see who you picked.
          </p>
        {/if}
      {/if}
    </div>
  </header>

  {#if phase === "open" || phase === "sent"}
    <div class="wrap page">
      {#each superlativeGroups as group (group.key)}
        <section aria-labelledby="lead-{group.key}">
          <h2 id="lead-{group.key}">{group.lead}…</h2>
          {#each group.items as entry (entry.key)}
            <button
              id="line-{entry.key}"
              class="line"
              type="button"
              disabled={phase === "sent"}
              onclick={() => openLine(entry.key, { keepGoing: !picks[entry.key] })}
            >
              <span class="words">{entry.text}</span>
              <span class="rule">
                {@render signature(picks[entry.key])}
                {#if !picks[entry.key] && phase === "open"}<span class="hint">Pick someone</span>{/if}
              </span>
            </button>
          {/each}
        </section>
      {/each}
    </div>
  {/if}

  {#if phase === "open"}
    <div class="sendbar">
      <div class="wrap">
        {#if problem}<p class="problem" role="alert">{problem}</p>{/if}
        <div class="row">
          <p class="count" aria-live="polite">{filled} of {keys.length}<span>{" filled in"}</span></p>
          <button class="solid" type="button" disabled={sending} onclick={send}>
            {sending ? "Sending…" : wasSent ? "Send my changes" : "Send my nominations"}
          </button>
        </div>
      </div>
    </div>
  {/if}
</div>

<dialog bind:this={sheet} class="sheet" aria-labelledby="sheet-title" onclose={onSheetClosed}
  onclick={(event) => event.target === sheet && closeSheet()}>
  {#if line}
    <div class="inner">
      <div class="tools">
        <button class="plain" type="button" onclick={closeSheet}>Close</button>
        {#if line !== ME}
          {#if picks[line] && !writing}
            <button class="plain" type="button" onclick={erase}>Erase</button>
          {:else}
            <button class="plain" type="button" disabled={Boolean(writing)} onclick={skip}>Skip</button>
          {/if}
        {/if}
      </div>
      <h2 bind:this={title} id="sheet-title" tabindex="-1" aria-live="polite">
        {line === ME ? "What's your name?" : `${item.lead} ${item.text}`}
      </h2>
      <p class="rule big" aria-hidden="true">
        {#key `${line}-${current}`}{@render signature(current, Boolean(writing))}{/key}
      </p>
      <input
        bind:this={search}
        bind:value={query}
        onkeydown={onSearchKey}
        type="search"
        placeholder="Search names"
        aria-label="Search names"
        autocomplete="off"
        autocapitalize="off"
        spellcheck="false"
        enterkeyhint="done"
      />
      <ul bind:this={list}>
        {#each found as person (person.id)}
          <li>
            <button type="button" aria-pressed={current === person.id} onclick={() => choose(person.id)}>{person.name}</button>
          </li>
        {:else}
          <li class="none">No instructor by that name. Try just the first few letters.</li>
        {/each}
      </ul>
    </div>
  {/if}
</dialog>

<style>
  .book,
  .sheet {
    --gold: #ffbd59;
    --ballpoint: #2340c4;
    --quiet: #5c5c5c;
    font-family: Rubik, system-ui, sans-serif;
    color: #000;
  }
  .book {
    min-height: 100vh;
    min-height: 100dvh;
  }
  .wrap {
    max-width: 47rem;
    margin: 0 auto;
    padding-inline: max(1.25rem, env(safe-area-inset-left)) max(1.25rem, env(safe-area-inset-right));
  }
  button {
    font: inherit;
    color: inherit;
    cursor: pointer;
  }
  button:disabled {
    cursor: default;
  }
  :is(button, input):focus-visible {
    outline: 3px solid var(--ballpoint);
    outline-offset: 3px;
  }

  .cover {
    background: var(--gold);
    padding-block: max(1.75rem, env(safe-area-inset-top)) 2.25rem;
  }
  .mark {
    display: block;
    height: 3.25rem;
    width: auto;
  }
  h1 {
    margin: 1.5rem 0 0;
    font-size: clamp(2.6rem, 11.5vw, 5rem);
    font-weight: 800;
    line-height: 0.98;
    letter-spacing: -0.035em;
    text-wrap: balance;
  }
  .intro {
    margin: 1.1rem 0 0;
    max-width: 34rem;
    font-size: 1.125rem;
    line-height: 1.5;
  }
  .private {
    margin: 1rem 0 0;
    max-width: 34rem;
    font-size: 0.9375rem;
    line-height: 1.5;
  }
  .after {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.75rem 1.5rem;
    margin-top: 1.75rem;
  }

  .page {
    padding-bottom: 9rem;
  }
  section h2 {
    position: sticky;
    top: 0;
    z-index: 1;
    margin: 0;
    padding: 1.6rem 0 0.7rem;
    background: #fff;
    font-size: clamp(1.75rem, 6.5vw, 2.5rem);
    font-weight: 800;
    line-height: 1.05;
    letter-spacing: -0.025em;
  }
  section + section {
    margin-top: 1.75rem;
  }

  /* One superlative: the words, then the line a name is written on. */
  .line {
    display: grid;
    width: 100%;
    padding: 1.1rem 0 0;
    border: 0;
    background: none;
    text-align: left;
  }
  .words {
    font-size: 1.125rem;
    font-weight: 500;
    line-height: 1.35;
  }
  .rule {
    display: flex;
    align-items: flex-end;
    min-height: 2.75rem;
    margin: 0;
    border-bottom: 1.5px solid #000;
  }
  .hint {
    padding-bottom: 0.45rem;
    font-size: 1rem;
    color: var(--quiet);
  }
  .own {
    margin-top: 1.25rem;
    max-width: 30rem;
  }
  .own .words {
    font-weight: 700;
  }
  .own .hint {
    color: #000;
  }
  .ink {
    display: block;
    padding-right: 0.3em;
    font-family: "Reenie Beanie", "Rubik", cursive;
    font-size: 2.25rem;
    line-height: 0.95;
    color: var(--ballpoint);
    overflow-wrap: anywhere;
  }
  .own .ink {
    color: #0f2590;
  }
  .fresh {
    animation: write 0.42s linear both;
  }
  @keyframes write {
    from {
      clip-path: inset(-20% 100% -20% -5%);
    }
    to {
      clip-path: inset(-20% -5% -20% -5%);
    }
  }

  .solid {
    min-height: 3rem;
    padding: 0.7rem 1.4rem;
    border: 0;
    border-radius: 0.5rem;
    background: #000;
    color: #fff;
    font-weight: 700;
  }
  .solid:hover:not(:disabled) {
    background: #333;
  }
  .solid:disabled {
    opacity: 0.6;
  }
  .plain {
    min-height: 2.75rem;
    padding: 0;
    border: 0;
    background: none;
    font-weight: 500;
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }

  .sendbar {
    position: fixed;
    inset: auto 0 0;
    z-index: 2;
    padding-block: 0.75rem max(0.75rem, env(safe-area-inset-bottom));
    background: var(--gold);
    /* iPhone Safari shows the page below a fixed bar, behind its toolbar. */
    box-shadow: 0 6rem 0 var(--gold);
  }
  .row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
  }
  .count {
    margin: 0;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }
  .problem {
    margin: 0 0 0.75rem;
    line-height: 1.45;
    font-weight: 500;
  }
  .row .solid,
  .count {
    white-space: nowrap;
  }
  @media (max-width: 30rem) {
    .count span {
      display: none;
    }
  }

  /* Full screen on a phone, so the keyboard only ever covers names. */
  .sheet {
    width: 100%;
    max-width: none;
    height: 100vh;
    height: 100dvh;
    max-height: none;
    margin: 0;
    padding: 0;
    border: 0;
    background: #fff;
  }
  .sheet::backdrop {
    background: rgb(0 0 0 / 0.55);
  }
  .inner {
    display: flex;
    flex-direction: column;
    height: 100%;
    padding: max(0.5rem, env(safe-area-inset-top)) 1.25rem 0;
  }
  .tools {
    display: flex;
    justify-content: space-between;
  }
  .sheet h2 {
    margin: 0.35rem 0 0;
    min-height: 2.2em;
    font-size: 1.625rem;
    font-weight: 800;
    line-height: 1.1;
    letter-spacing: -0.02em;
    text-wrap: balance;
  }
  .sheet h2:focus {
    outline: none;
  }
  .big {
    min-height: 3.1rem;
  }
  .big .ink {
    font-size: 2.6rem;
  }
  .sheet input {
    margin: 1rem 0 0.35rem;
    min-height: 3rem;
    padding: 0 0.9rem;
    border: 0;
    border-radius: 0.5rem;
    background: #efefef;
    font: inherit;
    font-size: 1.0625rem;
    color: #000;
  }
  .sheet input::placeholder {
    color: var(--quiet);
  }
  .sheet ul {
    flex: 1;
    min-height: 0;
    margin: 0 -1.25rem;
    padding: 0 0 max(1.5rem, env(safe-area-inset-bottom));
    list-style: none;
    overflow-y: auto;
    overscroll-behavior: contain;
  }
  .sheet li button {
    width: 100%;
    min-height: 3rem;
    padding: 0.5rem 1.25rem;
    border: 0;
    background: none;
    font-size: 1.0625rem;
    text-align: left;
  }
  .sheet li button:focus-visible {
    outline-offset: -3px;
  }
  .sheet li button[aria-pressed="true"] {
    background: var(--gold);
    font-weight: 600;
  }
  @media (hover: hover) {
    .sheet li button:hover {
      background: #fff0d6;
    }
    .line:hover:not(:disabled) .rule {
      border-bottom-color: var(--ballpoint);
    }
    .line:hover:not(:disabled) .hint {
      color: var(--ballpoint);
    }
  }
  .none {
    padding: 1rem 1.25rem;
    line-height: 1.5;
  }

  @media (min-width: 40rem) {
    .cover {
      padding-block: 3rem 3rem;
    }
    .line {
      grid-template-columns: 1fr 1fr;
      align-items: end;
      gap: 0 1.5rem;
      padding-top: 0.6rem;
    }
    .line .words {
      padding-bottom: 0.35rem;
    }
    .own {
      grid-template-columns: auto 1fr;
    }
    .sheet {
      width: 30rem;
      height: min(44rem, 88dvh);
      margin: auto;
      border-radius: 0.75rem;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .fresh {
      animation: none;
    }
  }
</style>
