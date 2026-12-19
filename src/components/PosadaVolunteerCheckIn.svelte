<script>
    // LSP Posadas volunteer check-in (Dec 19 2026), temporary, on /checkin.
    // Flag, end time and removal notes: src/data/posadaVolunteerCheckIn.js.
    // Data: Supabase RPCs posada_vol_list / _check_in / _undo / _add_walk_in.
    // Sync: polls every 10 s (and on tab focus); the table is closed to the
    // Data API, so realtime row events cannot reach this anonymous page.
    import { onMount } from "svelte";
    import { getSupabaseClient, SUPABASE_CONFIG_ERROR } from "../lib/supabaseClient";
    import {
        posadaCheckInNight,
        posadaCheckInHours,
        posadaVolunteerCheckInEndsAt,
    } from "../data/posadaVolunteerCheckIn.js";

    const POLL_MS = 10000;
    const supabase = SUPABASE_CONFIG_ERROR ? null : getSupabaseClient();

    let rows = $state([]);
    let loaded = $state(false);
    let loadError = $state("");
    let actionError = $state("");
    let busy = $state({}); // id -> true while a write is in flight
    let over = $state(Date.now() >= Date.parse(posadaVolunteerCheckInEndsAt));

    // Walk-in form
    let walkName = $state("");
    let walkHours = $state([]);
    let walkError = $state("");
    let walkSaving = $state(false);
    let walkOpen = $state(false);

    // A poll that started before a write finished is stale: drop it.
    let writeEpoch = 0;
    let inFlightWrites = 0;

    const sorted = $derived(
        [...rows].sort((a, b) => {
            const ah = Math.min(...a.hours);
            const bh = Math.min(...b.hours);
            if (ah !== bh) return ah - bh;
            return a.display_name.localeCompare(b.display_name);
        }),
    );
    const hereCount = $derived(rows.filter((r) => r.checked_in_at).length);

    function withTimeout(promise, ms) {
        return Promise.race([
            promise,
            new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), ms)),
        ]);
    }

    const h12 = (h) => (h > 12 ? h - 12 : h);

    // [17, 18, 21] -> "5 to 7 pm and 9 to 10 pm"
    function hoursText(hours) {
        const hs = [...new Set(hours)].sort((a, b) => a - b);
        const blocks = [];
        for (const h of hs) {
            const last = blocks[blocks.length - 1];
            if (last && last[1] === h) last[1] = h + 1;
            else blocks.push([h, h + 1]);
        }
        return blocks.map(([s, e]) => `${h12(s)} to ${h12(e)} pm`).join(" and ");
    }

    function notesText(r) {
        const notes = [];
        if (r.spanish) notes.push("Speaks Spanish");
        if (r.loteria) notes.push("Lotería");
        if (r.walk_in) notes.push("Walk-in");
        return notes.join(" · ");
    }

    const timeFmt = new Intl.DateTimeFormat("en-US", {
        timeZone: "America/Chicago",
        hour: "numeric",
        minute: "2-digit",
    });
    const sinceText = (iso) =>
        timeFmt.format(new Date(iso)).replace(/\s?AM$/, " am").replace(/\s?PM$/, " pm");

    async function load() {
        if (!supabase || over) return;
        const epoch = writeEpoch;
        try {
            const { data, error } = await withTimeout(supabase.rpc("posada_vol_list"), 12000);
            if (error) throw error;
            if (epoch !== writeEpoch || inFlightWrites > 0) return; // stale
            rows = (data ?? []).map((r) => ({ ...r, hours: r.hours ?? [] }));
            loadError = "";
            loaded = true;
        } catch (e) {
            loadError = "Can't reach the volunteer list right now. Trying again every few seconds.";
        }
    }

    function setRow(id, patch) {
        rows = rows.map((r) => (r.id === id ? { ...r, ...patch } : r));
    }

    async function write(id, rpcName, optimistic, failText) {
        if (busy[id]) return;
        const before = rows.find((r) => r.id === id);
        if (!before) return;
        actionError = "";
        busy = { ...busy, [id]: true };
        writeEpoch++;
        inFlightWrites++;
        setRow(id, optimistic);
        try {
            const { data, error } = await withTimeout(supabase.rpc(rpcName, { p_id: id }), 12000);
            if (error || !data?.ok) throw error ?? new Error(data?.error || "failed");
            if (rpcName === "posada_vol_check_in") setRow(id, { checked_in_at: data.checked_in_at });
        } catch (e) {
            setRow(id, { checked_in_at: before.checked_in_at });
            actionError = `${failText} for ${before.display_name} didn't save. Check the connection and try again.`;
        } finally {
            inFlightWrites--;
            writeEpoch++;
            const { [id]: _, ...rest } = busy;
            busy = rest;
        }
    }

    const checkIn = (r) =>
        write(r.id, "posada_vol_check_in", { checked_in_at: new Date().toISOString() }, "Check-in");
    const undo = (r) => write(r.id, "posada_vol_undo", { checked_in_at: null }, "Undo");

    function toggleHour(h) {
        walkHours = walkHours.includes(h) ? walkHours.filter((x) => x !== h) : [...walkHours, h];
    }

    async function addWalkIn(event) {
        event.preventDefault();
        if (walkSaving) return;
        const name = String(walkName ?? "").replace(/\s+/g, " ").trim();
        if (!name) {
            walkError = "Add their name.";
            return;
        }
        if (name.length > 60) {
            walkError = "Keep the name under 60 characters.";
            return;
        }
        if (walkHours.length === 0) {
            walkError = "Pick at least one hour.";
            return;
        }
        walkError = "";
        walkSaving = true;
        const tempId = `temp-${Date.now()}`;
        const parts = name.split(" ");
        const display =
            parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.` : parts[0];
        const hours = [...walkHours].sort((a, b) => a - b);
        writeEpoch++;
        inFlightWrites++;
        rows = [
            ...rows,
            {
                id: tempId,
                display_name: display,
                hours,
                spanish: false,
                loteria: false,
                walk_in: true,
                checked_in_at: new Date().toISOString(),
            },
        ];
        busy = { ...busy, [tempId]: true };
        try {
            const { data, error } = await withTimeout(
                supabase.rpc("posada_vol_add_walk_in", { p_name: name, p_hours: hours }),
                12000,
            );
            if (error || !data?.ok) throw error ?? new Error(data?.error || "failed");
            setRow(tempId, {
                id: data.id,
                display_name: data.display_name,
                hours: data.hours,
                checked_in_at: data.checked_in_at,
            });
            walkName = "";
            walkHours = [];
            walkOpen = false;
        } catch (e) {
            rows = rows.filter((r) => r.id !== tempId);
            walkError = "Couldn't add them. Check the connection and try again.";
        } finally {
            const { [tempId]: _, ...rest } = busy;
            busy = rest;
            inFlightWrites--;
            writeEpoch++;
            walkSaving = false;
        }
    }

    onMount(() => {
        if (!supabase) {
            loadError = "The volunteer list is unavailable on this device.";
            return;
        }
        load();
        const timer = setInterval(() => {
            over = Date.now() >= Date.parse(posadaVolunteerCheckInEndsAt);
            if (!document.hidden) load();
        }, POLL_MS);
        const onVisible = () => {
            if (!document.hidden) load();
        };
        document.addEventListener("visibilitychange", onVisible);
        window.addEventListener("focus", onVisible);
        return () => {
            clearInterval(timer);
            document.removeEventListener("visibilitychange", onVisible);
            window.removeEventListener("focus", onVisible);
        };
    });
</script>

{#if !over}
    <section class="pv" aria-labelledby="pv-title">
        <div class="pv-wrap">
            <h2 id="pv-title" class="pv-title">{posadaCheckInNight.title}</h2>
            <p class="pv-when">
                <span class="pv-nowrap">{posadaCheckInNight.dateLabel}</span>{" · "}<span
                    class="pv-nowrap">{posadaCheckInNight.hoursLabel}</span
                >
            </p>

            {#if loaded}
                <p class="pv-count" aria-live="polite">{hereCount} of {rows.length} here</p>
            {:else if !loadError}
                <p class="pv-count pv-muted">Loading the list…</p>
            {/if}

            {#if loadError}
                <p class="pv-error" role="alert">{loadError}</p>
            {/if}
            {#if actionError}
                <p class="pv-error" role="alert">{actionError}</p>
            {/if}

            {#if loaded}
                <ul class="pv-list">
                    {#each sorted as r (r.id)}
                        <li class="pv-row" class:is-here={!!r.checked_in_at}>
                            <div class="pv-who">
                                <p class="pv-name">{r.display_name}</p>
                                <p class="pv-hours">{hoursText(r.hours)}</p>
                                {#if notesText(r)}
                                    <p class="pv-notes">{notesText(r)}</p>
                                {/if}
                                {#if r.checked_in_at}
                                    <p class="pv-since">Here since {sinceText(r.checked_in_at)}</p>
                                {/if}
                            </div>
                            <div class="pv-act">
                                {#if r.checked_in_at}
                                    <button
                                        type="button"
                                        class="pv-undo"
                                        disabled={!!busy[r.id]}
                                        onclick={() => undo(r)}
                                        aria-label={`Undo check-in for ${r.display_name}`}>Undo</button
                                    >
                                {:else}
                                    <button
                                        type="button"
                                        class="pv-btn"
                                        disabled={!!busy[r.id]}
                                        onclick={() => checkIn(r)}
                                        aria-label={`Check in ${r.display_name}`}>Check in</button
                                    >
                                {/if}
                            </div>
                        </li>
                    {/each}
                </ul>

                <div class="pv-walk">
                    {#if !walkOpen}
                        <button type="button" class="pv-link" onclick={() => (walkOpen = true)}
                            >Not on the list? Add a volunteer</button
                        >
                    {:else}
                        <form class="pv-form" onsubmit={addWalkIn} novalidate>
                            <h3 class="pv-h2">Not on the list?</h3>
                            <label class="pv-label" for="pv-walk-name">Name</label>
                            <input
                                id="pv-walk-name"
                                class="pv-input"
                                type="text"
                                autocomplete="off"
                                autocapitalize="words"
                                maxlength="60"
                                bind:value={walkName}
                            />
                            <fieldset class="pv-fieldset">
                                <legend class="pv-label">Hours</legend>
                                <div class="pv-hourgrid">
                                    {#each posadaCheckInHours as h (h.hour)}
                                        <label class="pv-hour">
                                            <input
                                                type="checkbox"
                                                checked={walkHours.includes(h.hour)}
                                                onchange={() => toggleHour(h.hour)}
                                            />
                                            <span>{h.label}</span>
                                        </label>
                                    {/each}
                                </div>
                            </fieldset>
                            {#if walkError}
                                <p class="pv-error" role="alert">{walkError}</p>
                            {/if}
                            <div class="pv-formrow">
                                <button type="submit" class="pv-btn" disabled={walkSaving}
                                    >{walkSaving ? "Adding…" : "Add and check in"}</button
                                >
                                <button
                                    type="button"
                                    class="pv-link"
                                    onclick={() => {
                                        walkOpen = false;
                                        walkError = "";
                                    }}>Cancel</button
                                >
                            </div>
                        </form>
                    {/if}
                </div>
            {/if}
        </div>
    </section>
{/if}

<style>
    .pv {
        --pv-paper: #fbf8f2;
        --pv-ink: #2b2d36;
        --pv-red: #d8382e;
        --pv-muted: rgb(43 45 54 / 0.74);
        --pv-rule: rgb(43 45 54 / 0.22);
        background-color: var(--pv-paper);
        color: var(--pv-ink);
        font-family: "Rubik", sans-serif;
        border-bottom: 3px solid var(--pv-ink);
        overflow-x: clip;
    }
    .pv-wrap {
        max-width: 40rem;
        margin: 0 auto;
        padding: 2rem 1rem 2.5rem;
    }
    .pv-title {
        font-family: "Mynerve", "Rubik", cursive;
        font-weight: 400;
        font-size: clamp(2.4rem, 11vw, 3.5rem);
        line-height: 1;
        text-wrap: balance;
    }
    .pv-when {
        margin-top: 0.75rem;
        font-size: 1.125rem;
        font-weight: 600;
        line-height: 1.4;
    }
    .pv-nowrap {
        white-space: nowrap;
    }
    .pv-count {
        margin-top: 1.25rem;
        font-size: 1.25rem;
        font-weight: 800;
        font-variant-numeric: tabular-nums;
    }
    .pv-muted {
        color: var(--pv-muted);
        font-weight: 500;
    }
    .pv-error {
        margin-top: 0.75rem;
        color: #b3261e;
        font-size: 1rem;
        font-weight: 600;
    }
    .pv-list {
        margin-top: 0.75rem;
        border-top: 1.5px solid var(--pv-ink);
    }
    .pv-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
        padding: 0.9rem 0;
        border-bottom: 1px solid var(--pv-rule);
    }
    .pv-who {
        min-width: 0;
    }
    .pv-name {
        font-size: 1.3rem;
        font-weight: 700;
        line-height: 1.2;
        overflow-wrap: anywhere;
    }
    .pv-hours {
        margin-top: 0.15rem;
        font-size: 1.0625rem;
        font-variant-numeric: tabular-nums;
    }
    .pv-notes {
        margin-top: 0.15rem;
        font-size: 0.95rem;
        color: var(--pv-muted);
    }
    .pv-since {
        margin-top: 0.3rem;
        font-size: 1.0625rem;
        font-weight: 700;
        color: var(--pv-red);
    }
    .pv-act {
        flex: none;
    }
    .pv-btn {
        min-height: 3.25rem;
        min-width: 7.5rem;
        padding: 0.75rem 1.25rem;
        border-radius: 6px;
        background-color: var(--pv-ink);
        color: var(--pv-paper);
        font-size: 1.125rem;
        font-weight: 700;
        line-height: 1.2;
        white-space: nowrap;
        cursor: pointer;
        touch-action: manipulation;
    }
    .pv-btn:active:not(:disabled) {
        transform: translateY(1px);
    }
    .pv-btn:disabled,
    .pv-undo:disabled {
        opacity: 0.55;
        cursor: progress;
    }
    .pv-undo,
    .pv-link {
        min-height: 2.75rem;
        padding: 0.5rem 0.25rem;
        color: var(--pv-ink);
        font-size: 1.0625rem;
        font-weight: 600;
        text-decoration: underline;
        text-decoration-color: rgb(43 45 54 / 0.4);
        text-decoration-thickness: 1.5px;
        text-underline-offset: 4px;
        cursor: pointer;
        touch-action: manipulation;
    }
    .pv-undo {
        min-width: 4.5rem;
    }
    .pv-link {
        padding-left: 0;
        text-align: left;
    }
    .pv-btn:focus-visible,
    .pv-undo:focus-visible,
    .pv-link:focus-visible,
    .pv-input:focus-visible {
        outline: 3px solid var(--pv-red);
        outline-offset: 3px;
    }
    .pv-walk {
        margin-top: 1.25rem;
    }
    .pv-h2 {
        font-size: 1.25rem;
        font-weight: 800;
    }
    .pv-form {
        display: grid;
        gap: 0.5rem;
    }
    .pv-label {
        margin-top: 0.5rem;
        font-size: 1rem;
        font-weight: 600;
    }
    .pv-input {
        width: 100%;
        min-height: 3rem;
        padding: 0.6rem 0.75rem;
        border: 1.5px solid var(--pv-ink);
        border-radius: 6px;
        background: #fff;
        color: var(--pv-ink);
        font-size: 1.0625rem;
    }
    .pv-fieldset {
        border: 0;
        padding: 0;
        margin: 0;
        min-width: 0;
    }
    .pv-hourgrid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 0 1rem;
        margin-top: 0.25rem;
    }
    .pv-hour {
        display: flex;
        align-items: center;
        gap: 0.6rem;
        min-height: 2.75rem;
        font-size: 1.0625rem;
        cursor: pointer;
    }
    .pv-hour input {
        width: 1.35rem;
        height: 1.35rem;
        accent-color: var(--pv-ink);
        flex: none;
    }
    .pv-formrow {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 1rem;
        margin-top: 0.5rem;
    }
</style>
