<script>
    // LSP Posadas volunteer check-in (Dec 19 2026), temporary, on /checkin.
    // Flag, end time and removal notes: src/data/posadaVolunteerCheckIn.js.
    // Data: Supabase RPCs posada_vol_list / _check_in / _undo / _add_walk_in.
    // Since v2 each row may carry `stations` ([{ station, time }]) from the
    // team's run of show; shown one per line under the hours.
    // Sync: polls every 10 s (and on tab focus); the table is closed to the
    // Data API, so realtime row events cannot reach this anonymous page.
    import { onMount } from "svelte";
    import { getSupabaseClient, SUPABASE_CONFIG_ERROR } from "../lib/supabaseClient";
    import {
        posadaCheckInNight,
        posadaCheckInHours,
        posadaVolunteerCheckInEndsAt,
        posadaStationLabels,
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

    // Admin mode. The PIN is only ever checked by Postgres; the page keeps the
    // last accepted PIN in sessionStorage (cleared by "Lock") and sends it
    // with every admin call.
    const PIN_KEY = "lsp-posada-admin-pin";
    const OTHER = "Other";
    const stationChoices = [...posadaStationLabels, OTHER];
    let adminPin = "";
    let adminMode = $state(false);
    let pinOpen = $state(false);
    let pinInput = $state("");
    let pinError = $state("");
    let pinChecking = $state(false);
    let editingId = $state(null);
    let draft = $state(null); // { stations: [{ choice, other, time }], hours, time }
    let editError = $state("");
    let editSaving = $state(false);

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
            rows = (data ?? []).map((r) => ({
                ...r,
                hours: r.hours ?? [],
                stations: Array.isArray(r.stations) ? r.stations : [],
            }));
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
                stations: [],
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

    const pinErrorText = (code) =>
        code === "throttled"
            ? "Too many tries. Wait a few minutes."
            : code === "closed"
              ? "Check-in has closed for tonight."
              : "That PIN did not work.";

    function storePin(pin) {
        try {
            if (pin) sessionStorage.setItem(PIN_KEY, pin);
            else sessionStorage.removeItem(PIN_KEY);
        } catch (e) {
            /* private mode: admin just asks again */
        }
    }

    async function verifyPin(pin) {
        const { data, error } = await withTimeout(
            supabase.rpc("posada_vol_admin_verify", { p_pin: pin }),
            12000,
        );
        if (error) throw error;
        return data ?? { ok: false };
    }

    async function openAdmin(event) {
        event.preventDefault();
        if (pinChecking) return;
        const pin = String(pinInput ?? "").trim();
        if (!pin) {
            pinError = "Enter the PIN.";
            return;
        }
        pinChecking = true;
        pinError = "";
        try {
            const res = await verifyPin(pin);
            if (res.ok) {
                adminPin = pin;
                adminMode = true;
                pinOpen = false;
                storePin(pin);
            } else {
                pinError = pinErrorText(res.error);
            }
        } catch (e) {
            pinError = "Couldn't reach the server. Try again.";
        } finally {
            pinInput = "";
            pinChecking = false;
        }
    }

    function lockAdmin() {
        adminMode = false;
        adminPin = "";
        editingId = null;
        draft = null;
        editError = "";
        storePin("");
    }

    const chicagoHM = new Intl.DateTimeFormat("en-GB", {
        timeZone: "America/Chicago",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
    });
    const toHM = (iso) => (iso ? chicagoHM.format(new Date(iso)) : "");
    // "18:05" -> Dec 19 6:05 pm Chicago; before 6 am counts as Dec 20.
    function fromHM(hm) {
        if (!hm) return null;
        const [h, m] = hm.split(":").map(Number);
        if (!Number.isFinite(h) || !Number.isFinite(m)) return undefined;
        const day = h < 6 ? "20" : "19";
        const pad = (n) => String(n).padStart(2, "0");
        return new Date(`2026-12-${day}T${pad(h)}:${pad(m)}:00-06:00`).toISOString();
    }

    function startEdit(r) {
        editError = "";
        editingId = r.id;
        draft = {
            stations: (r.stations ?? []).map((s) =>
                posadaStationLabels.includes(s.station)
                    ? { choice: s.station, other: "", time: s.time }
                    : { choice: OTHER, other: s.station, time: s.time },
            ),
            hours: [...r.hours],
            time: toHM(r.checked_in_at),
        };
    }

    function cancelEdit() {
        editingId = null;
        draft = null;
        editError = "";
    }

    function draftToggleHour(h) {
        draft.hours = draft.hours.includes(h)
            ? draft.hours.filter((x) => x !== h)
            : [...draft.hours, h];
    }

    function addStationLine() {
        if (draft.stations.length < 4)
            draft.stations = [...draft.stations, { choice: posadaStationLabels[0], other: "", time: "" }];
    }

    function removeStationLine(i) {
        draft.stations = draft.stations.filter((_, j) => j !== i);
    }

    const clean = (v) => String(v ?? "").replace(/\s+/g, " ").trim();

    async function saveEdit(event, r) {
        event.preventDefault();
        if (editSaving || !draft) return;
        const stations = draft.stations.map((l) => ({
            station: clean(l.choice === OTHER ? l.other : l.choice),
            time: clean(l.time),
        }));
        if (stations.some((s) => !s.station)) return (editError = "Name every station, or remove the empty line.");
        if (stations.some((s) => s.station.length > 40)) return (editError = "Keep station names under 40 characters.");
        if (stations.some((s) => !s.time)) return (editError = "Add a time to every station, for example 6:30 to 7:30 pm.");
        if (stations.some((s) => s.time.length > 30)) return (editError = "Keep station times under 30 characters.");
        if (draft.hours.length === 0) return (editError = "Pick at least one hour.");
        const checkedIn = fromHM(draft.time);
        if (checkedIn === undefined) return (editError = "Pick a check-in time, or tap Not checked in.");
        if (
            checkedIn &&
            (Date.parse(checkedIn) < Date.parse("2026-12-19T12:00:00-06:00") ||
                Date.parse(checkedIn) >= Date.parse("2026-12-20T06:00:00-06:00"))
        )
            return (editError = "Pick a check-in time between noon tonight and 6 am.");

        const hours = [...new Set(draft.hours)].sort((a, b) => a - b);
        const before = rows.find((x) => x.id === r.id);
        if (!before) return cancelEdit();
        const prev = { stations: before.stations, hours: before.hours, checked_in_at: before.checked_in_at };
        editError = "";
        editSaving = true;
        busy = { ...busy, [r.id]: true };
        writeEpoch++;
        inFlightWrites++;
        setRow(r.id, { stations, hours, checked_in_at: checkedIn });
        try {
            const { data, error } = await withTimeout(
                supabase.rpc("posada_vol_admin_update", {
                    p_pin: adminPin,
                    p_id: r.id,
                    p_stations: stations,
                    p_hours: hours,
                    p_checked_in_at: checkedIn,
                }),
                12000,
            );
            if (error) throw error;
            if (!data?.ok) {
                setRow(r.id, prev);
                if (["bad_pin", "throttled", "closed"].includes(data?.error)) {
                    lockAdmin();
                    actionError = `${pinErrorText(data?.error)} Admin is locked.`;
                } else {
                    editError = `Changes for ${before.display_name} didn't save. Check the entries and try again.`;
                }
                return;
            }
            setRow(r.id, data.row);
            cancelEdit();
        } catch (e) {
            setRow(r.id, prev);
            editError = `Changes for ${before.display_name} didn't save. Check the connection and try again.`;
        } finally {
            const { [r.id]: _, ...rest } = busy;
            busy = rest;
            inFlightWrites--;
            writeEpoch++;
            editSaving = false;
        }
    }

    onMount(() => {
        if (!supabase) {
            loadError = "The volunteer list is unavailable on this device.";
            return;
        }
        load();
        let saved = "";
        try {
            saved = sessionStorage.getItem(PIN_KEY) || "";
        } catch (e) {
            saved = "";
        }
        if (saved) {
            verifyPin(saved)
                .then((res) => {
                    if (res.ok) {
                        adminPin = saved;
                        adminMode = true;
                    } else storePin("");
                })
                .catch(() => {});
        }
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
                            <div class="pv-rowtop">
                            <div class="pv-who">
                                <p class="pv-name">{r.display_name}</p>
                                <p class="pv-hours">{hoursText(r.hours)}</p>
                                {#each r.stations ?? [] as s, i (i)}
                                    <p class="pv-station">{`${s.station} · ${s.time}`}</p>
                                {/each}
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
                                {#if adminMode}
                                    <button
                                        type="button"
                                        class="pv-link pv-edit-link"
                                        onclick={() => (editingId === r.id ? cancelEdit() : startEdit(r))}
                                        aria-expanded={editingId === r.id}
                                        aria-label={`${editingId === r.id ? "Close editor for" : "Edit"} ${r.display_name}`}
                                        >{editingId === r.id ? "Close" : "Edit"}</button
                                    >
                                {/if}
                            </div>
                            </div>
                            {#if adminMode && editingId === r.id && draft}
                                <form class="pv-edit" onsubmit={(e) => saveEdit(e, r)} novalidate>
                                    <fieldset class="pv-fieldset">
                                        <legend class="pv-label">Stations</legend>
                                        {#each draft.stations as line, i (i)}
                                            <div class="pv-sline">
                                                <select
                                                    class="pv-input"
                                                    bind:value={line.choice}
                                                    aria-label={`Station ${i + 1}`}
                                                >
                                                    {#each stationChoices as label (label)}
                                                        <option value={label}>{label}</option>
                                                    {/each}
                                                </select>
                                                {#if line.choice === OTHER}
                                                    <input
                                                        class="pv-input"
                                                        type="text"
                                                        maxlength="40"
                                                        autocomplete="off"
                                                        placeholder="Station name"
                                                        aria-label={`Station ${i + 1} name`}
                                                        bind:value={line.other}
                                                    />
                                                {/if}
                                                <input
                                                    class="pv-input"
                                                    type="text"
                                                    maxlength="30"
                                                    autocomplete="off"
                                                    placeholder="6:30 to 7:30 pm"
                                                    aria-label={`Station ${i + 1} time`}
                                                    bind:value={line.time}
                                                />
                                                <button
                                                    type="button"
                                                    class="pv-link"
                                                    onclick={() => removeStationLine(i)}
                                                    aria-label={`Remove station ${i + 1}`}>Remove</button
                                                >
                                            </div>
                                        {/each}
                                        {#if draft.stations.length === 0}
                                            <p class="pv-notes">No stations.</p>
                                        {/if}
                                        {#if draft.stations.length < 4}
                                            <button type="button" class="pv-link" onclick={addStationLine}
                                                >Add a station</button
                                            >
                                        {/if}
                                    </fieldset>
                                    <fieldset class="pv-fieldset">
                                        <legend class="pv-label">Hours</legend>
                                        <div class="pv-hourgrid">
                                            {#each posadaCheckInHours as h (h.hour)}
                                                <label class="pv-hour">
                                                    <input
                                                        type="checkbox"
                                                        checked={draft.hours.includes(h.hour)}
                                                        onchange={() => draftToggleHour(h.hour)}
                                                    />
                                                    <span>{h.label}</span>
                                                </label>
                                            {/each}
                                        </div>
                                    </fieldset>
                                    <label class="pv-label" for={`pv-time-${r.id}`}>Check-in time</label>
                                    <div class="pv-formrow">
                                        <input
                                            id={`pv-time-${r.id}`}
                                            class="pv-input pv-time"
                                            type="time"
                                            bind:value={draft.time}
                                        />
                                        <button type="button" class="pv-link" onclick={() => (draft.time = "")}
                                            >Not checked in</button
                                        >
                                    </div>
                                    {#if !draft.time}
                                        <p class="pv-notes">Not checked in.</p>
                                    {/if}
                                    {#if editError}
                                        <p class="pv-error" role="alert">{editError}</p>
                                    {/if}
                                    <div class="pv-formrow">
                                        <button type="submit" class="pv-btn" disabled={editSaving}
                                            >{editSaving ? "Saving…" : "Save"}</button
                                        >
                                        <button type="button" class="pv-link" onclick={cancelEdit}>Cancel</button>
                                    </div>
                                </form>
                            {/if}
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

                <div class="pv-admin">
                    {#if adminMode}
                        <p class="pv-admin-on">
                            Admin mode is on.
                            <button type="button" class="pv-link" onclick={lockAdmin}>Lock</button>
                        </p>
                    {:else if !pinOpen}
                        <button
                            type="button"
                            class="pv-link pv-quiet"
                            onclick={() => {
                                pinOpen = true;
                                pinError = "";
                            }}>Admin</button
                        >
                    {:else}
                        <form class="pv-form" onsubmit={openAdmin} novalidate>
                            <label class="pv-label" for="pv-pin">Admin PIN</label>
                            <input
                                id="pv-pin"
                                class="pv-input pv-pin"
                                type="password"
                                inputmode="numeric"
                                autocomplete="off"
                                maxlength="32"
                                bind:value={pinInput}
                            />
                            {#if pinError}
                                <p class="pv-error" role="alert">{pinError}</p>
                            {/if}
                            <div class="pv-formrow">
                                <button type="submit" class="pv-btn" disabled={pinChecking}
                                    >{pinChecking ? "Checking…" : "Open admin"}</button
                                >
                                <button
                                    type="button"
                                    class="pv-link"
                                    onclick={() => {
                                        pinOpen = false;
                                        pinInput = "";
                                        pinError = "";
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
        padding: 0.9rem 0;
        border-bottom: 1px solid var(--pv-rule);
    }
    .pv-rowtop {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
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
    .pv-station {
        margin-top: 0.15rem;
        font-size: 1.0625rem;
        font-weight: 600;
        line-height: 1.35;
        overflow-wrap: anywhere;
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
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 0.25rem;
    }
    .pv-edit-link {
        padding-right: 0.25rem;
    }
    .pv-edit {
        display: grid;
        gap: 0.5rem;
        margin-top: 0.75rem;
        padding-top: 0.75rem;
        border-top: 1px solid var(--pv-rule);
    }
    .pv-sline {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        gap: 0.4rem;
        margin-top: 0.4rem;
        padding-bottom: 0.4rem;
    }
    .pv-sline .pv-link {
        justify-self: start;
    }
    @media (min-width: 640px) {
        .pv-sline {
            grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr) auto;
            align-items: center;
        }
        .pv-sline:has(input + input) {
            grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr) auto;
        }
    }
    .pv-time {
        width: auto;
        min-width: 9rem;
    }
    .pv-pin {
        max-width: 12rem;
    }
    .pv-admin {
        margin-top: 2rem;
    }
    .pv-quiet {
        color: var(--pv-muted);
        font-weight: 500;
        font-size: 1rem;
    }
    .pv-admin-on {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 0.75rem;
        font-size: 1rem;
        color: var(--pv-muted);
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
    .pv-input:focus-visible,
    select.pv-input:focus-visible {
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
