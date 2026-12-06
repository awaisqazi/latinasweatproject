<!--
  Shift Tasks: the inline editor of one assignment (opened by Edit, Options or
  "Add your own task"). Every change saves at once through onSave (text and
  note when the field is left or Enter is pressed); a field with a problem says
  so next to it and is not saved. A new task of the chair's own (no `row`) is
  created through onCreate once it has words.
  Fields: the task (editable for the chair's own words, read-only for a manual
  task), Repeats (Just this day, Every week on with seven weekday boxes, Every
  day), From and Until for repeating tasks, Time with Clear, For (hidden and
  explained for opening and closing tasks), Who ("Any coordinator", then the
  coordinators on the Time Clock by name; a person no longer listed stays as
  the current choice under the row's employee_name), Note. Done closes it. Remove asks,
  for a repeating task on a day, whether to leave out only that day or remove
  it everywhere.
  Text is rendered as text, never {@html}.
-->
<script>
  import { onMount, tick, untrack } from "svelte";
  import Button from "../ui/Button.svelte";
  import { ASSIGN_LIMITS } from "../../../lib/opsManual/schema.js";
  import { plain } from "../../../lib/opsManual/text.js";
  import {
    REPEAT_CHOICES,
    WEEKDAY_CHOICES,
    WHEN_OPTIONS,
    fixedWhen,
    fixedWhenLine,
    formFrom,
    formProblems,
    formToAssignment,
    longDay,
    switchRepeat,
    toggleWeekday,
  } from "../../../lib/dashboard/shiftTasks.js";

  let {
    row = null,
    task = null, // { text, part, room } for a manual task
    date = "", // the day being looked at; "" in the Repeating tab
    today = "",
    coordinators = [], // [{ id, name }] a task can be for
    disabled = false,
    idBase = "st-edit",
    onSave = () => {},
    onCreate = () => {},
    onRemove = () => {}, // ("delete" | "skip")
    onDone = () => {},
  } = $props();

  // A new task starts as "just this day" on the day being looked at; without a
  // day the form has a problem and would never save.
  let form = $state(
    untrack(() => {
      const f = formFrom(row);
      if (!row && f.repeat === "once" && !f.on_date) f.on_date = date || today;
      return f;
    }),
  );
  let shown = $state({}); // fields whose problem is on screen
  let removing = $state(false);

  // The server's id replaces the one the view made up while it was saving.
  $effect(() => {
    const id = row?.id ?? null;
    untrack(() => {
      if (id && form.id !== id) form.id = id;
    });
  });

  const problems = $derived(formProblems(form));
  const isNew = $derived(!row);
  const fixed = $derived(task ? fixedWhen(task.part) : null);
  const repeating = $derived(form.repeat !== "once");
  const fid = (name) => `${idBase}-${name}`;
  // Who: the coordinators, plus the current person when they are no longer listed.
  const whoOptions = $derived.by(() => {
    const list = (Array.isArray(coordinators) ? coordinators : []).map((c) => ({ id: String(c.id).toLowerCase(), name: c.name }));
    if (form.employee_id && !list.some((c) => c.id === form.employee_id)) {
      list.push({ id: form.employee_id, name: row?.employee_name || "Someone no longer on the Time Clock" });
    }
    return list;
  });
  const selectClass = "select min-h-11! w-auto! max-w-full"; // `.select` is width: 100% outside any layer
  const linkClass =
    "min-h-11 rounded-control px-3 text-sm font-semibold text-accent-strong underline-offset-2 hover:underline disabled:cursor-not-allowed disabled:text-ink/35 disabled:no-underline";

  /** Saves the form when it has no problem; shows the problems of the fields named. */
  function commit(...fields) {
    for (const f of fields) shown[f] = true;
    if (Object.keys(problems).length) return;
    const payload = formToAssignment(form);
    if (isNew) onCreate(payload);
    else onSave(payload);
  }

  function setRepeat(value) {
    form = switchRepeat(form, value, date || today);
    commit("weekdays", "on_date", "ends_on");
  }

  function setDay(day, on) {
    form = toggleWeekday(form, day, on);
    commit("weekdays");
  }

  function clearTime() {
    form.at_time = "";
    commit();
  }

  function onEnter(event, field) {
    if (event.key === "Enter") {
      event.preventDefault();
      commit(field);
    }
  }

  function remove() {
    if (isNew) {
      onDone();
      return;
    }
    if (repeating && date) removing = true;
    else onRemove("delete");
  }

  const onceHint = $derived(
    form.repeat === "once" && form.on_date ? `Only on ${longDay(form.on_date, today)}.` : "",
  );

  onMount(async () => {
    await tick();
    document.getElementById(isNew ? fid("text") : fid("box"))?.focus();
  });
</script>

<div id={fid("box")} tabindex="-1" class="mt-2 space-y-4 rounded-control border border-ink/12 bg-canvas/60 p-3 outline-none focus-visible:ring-2 focus-visible:ring-accent sm:p-4" role="group" aria-label="Edit task">
  {#if task}
    <div>
      <p class="text-xs font-semibold text-ink/60">Task</p>
      <p class="text-sm leading-6 text-ink">{plain(task.text)}{#if task.room}{" "}<span class="text-ink/60">· {task.room}</span>{/if}</p>
    </div>
  {:else}
    <div>
      <label for={fid("text")} class="text-xs font-semibold text-ink/60">Task</label>
      <input
        id={fid("text")}
        class="input min-h-11"
        type="text"
        maxlength={ASSIGN_LIMITS.text}
        placeholder="Like Refill the water station"
        autocomplete="off"
        enterkeyhint="done"
        bind:value={form.text}
        aria-invalid={shown.text && problems.text ? "true" : undefined}
        aria-describedby={shown.text && problems.text ? `${fid("text")}-error` : undefined}
        {disabled}
        onchange={() => commit("text")}
        onkeydown={(e) => onEnter(e, "text")}
      />
      {#if shown.text && problems.text}
        <p id="{fid('text')}-error" class="mt-1 text-xs font-medium text-red-700">{problems.text}</p>
      {/if}
    </div>
  {/if}

  <fieldset>
    <legend class="text-xs font-semibold text-ink/60">Repeats</legend>
    <div class="mt-1 flex flex-col gap-x-5 sm:flex-row sm:flex-wrap">
      {#each REPEAT_CHOICES as choice (choice.value)}
        <label class="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-ink">
          <input
            type="radio"
            name={fid("repeat")}
            class="h-5 w-5 shrink-0 cursor-pointer accent-[var(--color-accent)]"
            value={choice.value}
            checked={form.repeat === choice.value}
            {disabled}
            onchange={() => setRepeat(choice.value)}
          />
          {choice.value === "once" && !date ? "Just one day" : choice.label}
        </label>
      {/each}
    </div>
    {#if onceHint}
      <p class="text-xs leading-5 text-ink/60">{onceHint}</p>
    {/if}
    {#if shown.on_date && problems.on_date}
      <p class="mt-1 text-xs font-medium text-red-700">{problems.on_date}</p>
    {/if}
  </fieldset>

  {#if form.repeat === "weekly"}
    <fieldset aria-describedby={shown.weekdays && problems.weekdays ? `${fid("days")}-error` : undefined}>
      <legend class="text-xs font-semibold text-ink/60">Every week on</legend>
      <div class="mt-1 grid grid-cols-4 gap-1 sm:grid-cols-7">
        {#each WEEKDAY_CHOICES as day (day.value)}
          <label class="flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-control border border-ink/12 bg-white px-2 text-sm text-ink has-[:checked]:border-ink has-[:checked]:font-semibold">
            <input
              type="checkbox"
              class="h-4 w-4 shrink-0 cursor-pointer accent-[var(--color-accent)]"
              checked={form.weekdays.includes(day.value)}
              {disabled}
              onchange={(e) => setDay(day.value, e.currentTarget.checked)}
            />
            <span aria-hidden="true">{day.short}</span><span class="sr-only">{day.long}</span>
          </label>
        {/each}
      </div>
      {#if shown.weekdays && problems.weekdays}
        <p id="{fid('days')}-error" class="mt-1 text-xs font-medium text-red-700">{problems.weekdays}</p>
      {/if}
    </fieldset>
  {/if}

  {#if repeating}
    <div class="flex flex-wrap gap-x-4 gap-y-2">
      <div>
        <label for={fid("from")} class="text-xs font-semibold text-ink/60">From (optional)</label>
        <input id={fid("from")} class="input min-h-11 w-auto!" type="date" bind:value={form.starts_on} {disabled} onchange={() => commit("ends_on")} />
      </div>
      <div>
        <label for={fid("until")} class="text-xs font-semibold text-ink/60">Until (optional)</label>
        <input
          id={fid("until")}
          class="input min-h-11 w-auto!"
          type="date"
          bind:value={form.ends_on}
          aria-invalid={shown.ends_on && problems.ends_on ? "true" : undefined}
          aria-describedby={shown.ends_on && problems.ends_on ? `${fid("until")}-error` : undefined}
          {disabled}
          onchange={() => commit("ends_on")}
        />
      </div>
    </div>
    {#if shown.ends_on && problems.ends_on}
      <p id="{fid('until')}-error" class="-mt-2 text-xs font-medium text-red-700">{problems.ends_on}</p>
    {/if}
  {/if}

  <div class="flex flex-wrap items-end gap-x-4 gap-y-3">
    <div>
      <label for={fid("time")} class="text-xs font-semibold text-ink/60">Time (optional)</label>
      <div class="flex items-center">
        <input id={fid("time")} class="input min-h-11 w-auto!" type="time" bind:value={form.at_time} {disabled} onchange={() => commit()} />
        {#if form.at_time}
          <button type="button" class={linkClass} {disabled} onclick={clearTime}>Clear<span class="sr-only"> the time</span></button>
        {/if}
      </div>
    </div>

    {#if !fixed}
      <div>
        <label for={fid("for")} class="block text-xs font-semibold text-ink/60">For</label>
        <select id={fid("for")} class={selectClass} bind:value={form.shift} {disabled} onchange={() => commit()}>
          {#each WHEN_OPTIONS as o (o.value)}
            <option value={o.value}>{o.label}</option>
          {/each}
        </select>
      </div>
    {/if}

    <div>
      <label for={fid("who")} class="block text-xs font-semibold text-ink/60">Who</label>
      <select id={fid("who")} class={selectClass} bind:value={form.employee_id} {disabled} onchange={() => commit()}>
        <option value="">Any coordinator</option>
        {#each whoOptions as c (c.id)}
          <option value={c.id}>{c.name}</option>
        {/each}
      </select>
    </div>
  </div>
  {#if fixed}
    <p class="-mt-2 text-xs leading-5 text-ink/60">{fixedWhenLine(fixed)}</p>
  {/if}

  <div>
    <label for={fid("note")} class="text-xs font-semibold text-ink/60">Note (optional)</label>
    <input
      id={fid("note")}
      class="input min-h-11"
      type="text"
      maxlength={ASSIGN_LIMITS.note}
      placeholder="Like use the blue cloths"
      autocomplete="off"
      enterkeyhint="done"
      bind:value={form.note}
      aria-invalid={shown.note && problems.note ? "true" : undefined}
      aria-describedby={shown.note && problems.note ? `${fid("note")}-error` : undefined}
      {disabled}
      onchange={() => commit("note")}
      onkeydown={(e) => onEnter(e, "note")}
    />
    {#if shown.note && problems.note}
      <p id="{fid('note')}-error" class="mt-1 text-xs font-medium text-red-700">{problems.note}</p>
    {/if}
  </div>

  {#if removing}
    <div class="rounded-control border border-ink/12 bg-white p-3" role="group" aria-labelledby="{fid('remove')}-title">
      <p id="{fid('remove')}-title" class="text-sm font-semibold text-ink">Remove this task from</p>
      <div class="mt-2 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <Button variant="secondary" class="min-h-11!" {disabled} onclick={() => onRemove("skip")}>Only {longDay(date, today)}</Button>
        <Button variant="danger" class="min-h-11!" {disabled} onclick={() => onRemove("delete")}>Every day it repeats</Button>
        <Button variant="ghost" class="min-h-11!" {disabled} onclick={() => (removing = false)}>Cancel</Button>
      </div>
    </div>
  {:else}
    <div class="flex flex-wrap items-center gap-2">
      <Button variant="primary" class="min-h-11!" onclick={onDone}>Done</Button>
      <Button variant="ghost" class="min-h-11!" {disabled} onclick={remove}>{isNew ? "Cancel" : "Remove"}</Button>
    </div>
  {/if}
</div>
