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
        posadaRunOfShowNight,
        posadaStationSlots,
        posadaGoodToKnow,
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

    // ---- v3: clock, run of show, "Where we need help" -----------------------
    // Minutes since midnight Dec 19 in Chicago; -Infinity before that day,
    // +Infinity after it. Ticks every 30 s (no network).
    const chicagoParts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Chicago",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
    });
    function nightMinutes(ms) {
        const p = Object.fromEntries(chicagoParts.formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
        const day = `${p.year}-${p.month}-${p.day}`;
        if (day < "2026-12-19") return -Infinity;
        if (day > "2026-12-19") return Infinity;
        return Number(p.hour) * 60 + Number(p.minute);
    }
    let nowMin = $state(nightMinutes(Date.now()));

    const hm = (t) => {
        const [h, m] = t.split(":").map(Number);
        return h * 60 + m;
    };
    // 1110 -> "6:30", 1080 -> "6"
    function clock12(min) {
        const h = Math.floor(min / 60) % 24;
        const m = min % 60;
        const h12v = h % 12 === 0 ? 12 : h % 12;
        return m ? `${h12v}:${String(m).padStart(2, "0")}` : `${h12v}`;
    }
    const mer = (min) => (Math.floor(min / 60) % 24 >= 12 ? "pm" : "am");
    function rangeLabel(a, b) {
        if (b == null) return `${clock12(a)} ${mer(a)}`;
        return mer(a) === mer(b)
            ? `${clock12(a)} to ${clock12(b)} ${mer(b)}`
            : `${clock12(a)} ${mer(a)} to ${clock12(b)} ${mer(b)}`;
    }
    const exactLabel = (min) => {
        const h = Math.floor(min / 60) % 24;
        const m = min % 60;
        return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, "0")} ${mer(min)}`;
    };

    // "6 to 7 pm", "6:30 to 7:30 pm", "7:30 to 9 pm", "5:00pm-6:00pm" -> [start, end] in minutes, or null.
    function parseRange(text) {
        const m = String(text ?? "")
            .toLowerCase()
            .replace(/\s+/g, " ")
            .trim()
            .match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\s*(?:to|-|\u2013)\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)$/);
        if (!m) return null;
        const toMin = (h, mm, ap) => {
            let hh = Number(h) % 12;
            if (ap === "pm") hh += 12;
            return hh * 60 + Number(mm || 0);
        };
        const end = toMin(m[4], m[5], m[6]);
        let start = toMin(m[1], m[2], m[3] || m[6]);
        if (!m[3] && start > end) start = toMin(m[1], m[2], m[6] === "pm" ? "am" : "pm");
        if (start >= end || Number(m[2] || 0) > 59 || Number(m[5] || 0) > 59) return null;
        return [start, end];
    }

    const runOfShow = posadaRunOfShowNight.map((item, i) => {
        const start = hm(item.start);
        const end = item.end ? hm(item.end) : null;
        return { ...item, key: i, startMin: start, endMin: end, label: rangeLabel(start, end) };
    });
    // A span is current while it runs; a moment for 15 minutes after it.
    const activeUntil = (it) => (it.endMin ?? it.startMin + 15);
    const isActive = (it, now) => now >= it.startMin && now < activeUntil(it);

    // "Food arrives" -> "food arrives"; names and acronyms keep their capitals.
    const KEEP_CAPS = ["Banda", "Trumpet", "LSP", "DJ"];
    function midSentence(text) {
        const first = text.split(/[\s,:]/)[0];
        if (KEEP_CAPS.includes(first) || first !== first.charAt(0) + first.slice(1).toLowerCase()) return text;
        return text.charAt(0).toLowerCase() + text.slice(1);
    }

    const rightNow = $derived.by(() => {
        const now = nowMin;
        if (!Number.isFinite(now) && now > 0) return null;
        const active = runOfShow.filter((it) => isActive(it, now));
        // Prefer spans over moments; among those, the latest start, then sheet order.
        const spans = active.filter((it) => it.endMin != null);
        const pool = spans.length ? spans : active;
        const current = pool.length
            ? pool.reduce((a, b) => (b.startMin > a.startMin ? b : a))
            : null;
        const next = runOfShow.find((it) => it.startMin > now) ?? null;
        if (!current && !next) return null;
        return {
            now: current ? current.what : null,
            next: next ? `${exactLabel(next.startMin)}, ${midSentence(next.what)}` : null,
        };
    });

    // Placement board, filled from the live roster.
    const board = $derived.by(() => {
        const now = nowMin;
        const stations = posadaStationSlots.map((st) => {
            const people = [];
            const unparsed = [];
            for (const r of rows) {
                for (const s of r.stations ?? []) {
                    if (s.station !== st.station) continue;
                    const range = parseRange(s.time);
                    if (range) people.push({ name: r.display_name, here: !!r.checked_in_at, range, id: r.id });
                    else unparsed.push({ name: r.display_name, here: !!r.checked_in_at, time: s.time, id: r.id });
                }
            }
            const slots = st.slots.map((sl, i) => {
                const a = hm(sl.start);
                const b = hm(sl.end);
                const seen = new Set();
                const covering = people
                    .filter((p) => p.range[0] < b && p.range[1] > a)
                    .filter((p) => (seen.has(p.id) ? false : seen.add(p.id)))
                    .sort((x, y) => x.name.localeCompare(y.name));
                const past = now >= b;
                const short = sl.wanted == null ? 0 : Math.max(0, sl.wanted - covering.length);
                let alert = "";
                if (short > 0 && !past) {
                    if (covering.length === 0) alert = sl.wanted === 1 ? "Needs someone" : `Needs ${sl.wanted} people`;
                    else alert = `Needs ${short} more`;
                }
                return { key: `${st.station}-${i}`, label: rangeLabel(a, b), covering, alert, past, floater: sl.wanted == null };
            });
            return { station: st.station, slots, unparsed };
        });
        const open = stations.reduce((n, st) => n + st.slots.filter((sl) => sl.alert).length, 0);
        const allEnded = stations.every((st) => st.slots.every((sl) => sl.past));
        return { stations, open, allEnded };
    });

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
        const clock = setInterval(() => {
            nowMin = nightMinutes(Date.now());
        }, 30000);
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
            clearInterval(clock);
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

            {#if rightNow}
                <p class="pv-rightnow" aria-live="polite">
                    {#if rightNow.now}<span class="pv-strong">Now:</span>{` ${rightNow.now}`}{/if}{#if rightNow.now && rightNow.next}{" · "}{/if}{#if rightNow.next}<span
                            class="pv-strong">Next:</span
                        >{` ${rightNow.next}`}{/if}
                </p>
            {/if}
            <p class="pv-jumps">
                <a class="pv-link" href="#pv-help">Where we need help</a>
                <a class="pv-link" href="#pv-show">Run of show</a>
            </p>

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
            {/if}

            <section id="pv-help" class="pv-sec" aria-labelledby="pv-help-title">
                <h3 id="pv-help-title" class="pv-sec-title">Where we need help</h3>
                {#if loaded}
                    <p class="pv-summary" class:is-open={board.open > 0}>
                        {board.allEnded
                            ? "All of tonight's slots have ended."
                            : board.open === 0
                            ? "Every slot is covered."
                            : board.open === 1
                              ? "1 slot still needs someone"
                              : `${board.open} slots still need someone`}
                    </p>
                    {#each board.stations as st (st.station)}
                        <div class="pv-station-block">
                            <h4 class="pv-station-name">{st.station}</h4>
                            <ul class="pv-slots">
                                {#each st.slots as sl (sl.key)}
                                    <li class="pv-slot" class:is-past={sl.past}>
                                        <span class="pv-slot-time">{sl.label}</span>
                                        <span class="pv-slot-who">
                                            {#if sl.covering.length === 0}
                                                <span class="pv-muted-text">{sl.floater ? "No one floating" : "No one yet"}</span>
                                            {:else}
                                                {#each sl.covering as c, i (c.id)}{#if i > 0}{", "}{/if}{c.name}{#if c.here}<span
                                                            class="pv-here">{" here"}</span
                                                        >{/if}{/each}
                                            {/if}
                                        </span>
                                        {#if sl.alert}
                                            <span class="pv-need">{sl.alert}</span>
                                        {/if}
                                    </li>
                                {/each}
                            </ul>
                            {#if st.unparsed.length}
                                <p class="pv-notes">
                                    Also here: {#each st.unparsed as u, i (u.id + u.time)}{#if i > 0}{", "}{/if}{`${u.name} (${u.time})`}{/each}
                                </p>
                            {/if}
                        </div>
                    {/each}
                {:else}
                    <p class="pv-notes">
                        {loadError ? "Can't load who is where right now. The run of show is below." : "Loading…"}
                    </p>
                {/if}
            </section>

            <section id="pv-show" class="pv-sec" aria-labelledby="pv-show-title">
                <h3 id="pv-show-title" class="pv-sec-title">Run of show</h3>
                <ol class="pv-show">
                    {#each runOfShow as it (it.key)}
                        <li
                            class="pv-show-item"
                            class:is-now={isActive(it, nowMin)}
                            class:is-past={nowMin >= activeUntil(it)}
                        >
                            <span class="pv-slot-time">{it.label}</span>
                            <span class="pv-show-what"
                                >{#if isActive(it, nowMin)}{"Now · "}{/if}{it.what}</span
                            >
                            <span class="pv-show-where"
                                >{it.where}{#if it.lead}{` · Lead: ${it.lead}`}{/if}</span
                            >
                        </li>
                    {/each}
                </ol>
                <p class="pv-good">{posadaGoodToKnow}</p>
            </section>

            {#if loaded}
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
    .pv-strong {
        font-weight: 800;
    }
    .pv-rightnow {
        margin-top: 0.4rem;
        font-size: 1.0625rem;
        line-height: 1.4;
    }
    .pv-jumps {
        margin-top: 0.25rem;
        display: flex;
        flex-wrap: wrap;
        column-gap: 1.25rem;
    }
    .pv-jumps .pv-link {
        display: inline-flex;
        align-items: center;
    }
    .pv-sec {
        margin-top: 2.5rem;
        scroll-margin-top: 6rem;
    }
    .pv-sec-title {
        font-family: "Mynerve", "Rubik", cursive;
        font-weight: 400;
        font-size: clamp(1.9rem, 8vw, 2.4rem);
        line-height: 1.05;
    }
    .pv-summary {
        margin-top: 0.5rem;
        font-size: 1.125rem;
        font-weight: 700;
    }
    .pv-summary.is-open {
        color: var(--pv-red);
    }
    .pv-station-block {
        margin-top: 1.1rem;
        padding-top: 0.6rem;
        border-top: 1.5px solid var(--pv-ink);
    }
    .pv-station-name {
        font-size: 1.2rem;
        font-weight: 800;
        line-height: 1.25;
    }
    .pv-slots {
        margin-top: 0.15rem;
    }
    .pv-slot,
    .pv-show-item {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        padding: 0.45rem 0;
        border-bottom: 1px solid var(--pv-rule);
        font-size: 1.0625rem;
        line-height: 1.35;
    }
    .pv-slot:last-child {
        border-bottom: 0;
    }
    .pv-slot-time {
        font-weight: 600;
        font-variant-numeric: tabular-nums;
    }
    .pv-slot-who {
        overflow-wrap: anywhere;
    }
    .pv-muted-text,
    .pv-here {
        color: var(--pv-muted);
    }
    .pv-need {
        color: var(--pv-red);
        font-weight: 700;
    }
    .pv-slot.is-past,
    .pv-show-item.is-past {
        color: var(--pv-muted);
    }
    @media (min-width: 640px) {
        .pv-slot {
            grid-template-columns: 9.5rem minmax(0, 1fr) auto;
            column-gap: 1rem;
            align-items: baseline;
        }
        .pv-show-item {
            grid-template-columns: 9.5rem minmax(0, 1fr);
            column-gap: 1rem;
        }
        .pv-show-where {
            grid-column: 2;
        }
    }
    .pv-show {
        margin-top: 0.75rem;
        border-top: 1.5px solid var(--pv-ink);
    }
    .pv-show-what {
        font-weight: 600;
        overflow-wrap: anywhere;
    }
    .pv-show-item.is-now .pv-show-what {
        font-weight: 800;
    }
    .pv-show-where {
        font-size: 0.975rem;
        color: var(--pv-muted);
        overflow-wrap: anywhere;
    }
    .pv-good {
        margin-top: 1rem;
        font-size: 1.0625rem;
        line-height: 1.45;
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
