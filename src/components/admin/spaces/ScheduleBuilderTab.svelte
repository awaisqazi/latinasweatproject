<!--
  Studio Spaces · Schedule tab: plan the weekly class timetable one month
  at a time. Logic and data calls: src/lib/dashboard/scheduleBuilder.js.
  Server contract: supabase/migrations/20261203120000_schedule_builder.sql.

  Names, formats and notes come from the database or an uploaded file:
  text only, never {@html}.
-->
<script>
  import { onMount, tick, untrack } from "svelte";
  import {
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    CircleCheck,
    CopyPlus,
    Download,
    FileUp,
    LockOpen,
    Trash2,
    X,
  } from "@lucide/svelte";
  import SlideOver from "../marketing/SlideOver.svelte";
  import Badge from "../ui/Badge.svelte";
  import Banner from "../ui/Banner.svelte";
  import Button from "../ui/Button.svelte";
  import ConfirmDialog from "../ui/ConfirmDialog.svelte";
  import Skeleton from "../ui/Skeleton.svelte";
  import SkeletonCard from "../ui/SkeletonCard.svelte";
  import Tabs from "../ui/Tabs.svelte";
  import ScheduleAttentionRail from "./ScheduleAttentionRail.svelte";
  import ScheduleDayList from "./ScheduleDayList.svelte";
  import ScheduleMoreMenu from "./ScheduleMoreMenu.svelte";
  import ScheduleRoomTable from "./ScheduleRoomTable.svelte";
  import ScheduleSlotDrawer from "./ScheduleSlotDrawer.svelte";
  import ScheduleStartPanel from "./ScheduleStartPanel.svelte";
  import { CLASS_ROOMS, ROOM_SHORT } from "../../../lib/dashboard/spacesAdmin.js";
  import {
    WEEK_ORDER,
    addMonths,
    buildRoster,
    chicagoToday,
    currentPlan,
    deletePlan,
    instructorLoad,
    loadMonthBookings,
    loadPlanSlots,
    loadPlans,
    loadHistoryRooms,
    loadRosterRows,
    loadTypeStats,
    minutesOf,
    monthLabel,
    monthStart,
    nameKey,
    nextPlanMonth,
    planSummary,
    planToCsv,
    recommendInstructors,
    savePlanSlot,
    setPlanStatus,
    slotLabel,
    slotWarnings,
    splitInstructors,
  } from "../../../lib/dashboard/scheduleBuilder.js";
  import { plural, sourceLine } from "./scheduleUi.js";
  import {
    assignSlots,
    buildRequestIndex,
    draftOptions,
    dropStates,
    formShareLink,
    isNotSetUp,
    loadRequestForm,
    loadRequests,
    ordinal,
    peopleBoard,
    recommendWithRequests,
    saveRequestForm,
  } from "../../../lib/dashboard/classRequests.js";
  import { setEligibility } from "../../../lib/dashboard/scheduleBuilder.js";
  import RequestFormDrawer from "./RequestFormDrawer.svelte";
  import AdjustPlanDrawer from "./AdjustPlanDrawer.svelte";
  import ScheduleAssignBar from "./ScheduleAssignBar.svelte";
  import ScheduleChoiceDialog from "./ScheduleChoiceDialog.svelte";
  import ScheduleDraftOptions from "./ScheduleDraftOptions.svelte";
  import SchedulePeopleRail from "./SchedulePeopleRail.svelte";
  import ScheduleRequestStrip from "./ScheduleRequestStrip.svelte";
  import { applyAssignments, askCounts, dropDecision, firstName, formState, previewMap, pushUndo } from "./assignUi.js";
  import { trackDrag } from "./assignDrag.js";
  import { copyText } from "./clipboard.js";

  let {
    supabase,
    dataVersion = 0,
    onChanged = () => {},
    assignRequest = null, // { month, n, openForm? }: open this month in assign mode, or its request form (from Class Requests)
    onShowAnswers = () => {}, // (month) => void: open the Class Requests tab on this month
  } = $props();

  const today = chicagoToday();
  const thisMonth = monthStart(today);
  const ROOM_TABS = [
    { id: "both", label: "Both rooms" },
    { id: CLASS_ROOMS[0], label: ROOM_SHORT[CLASS_ROOMS[0]] },
    { id: CLASS_ROOMS[1], label: ROOM_SHORT[CLASS_ROOMS[1]] },
  ];

  // Data
  let phase = $state("loading"); // loading | off | error | ready
  let loadError = $state("");
  let plans = $state.raw([]);
  let rosterRows = $state.raw({ formats: [], instructors: [], links: [] });
  let typeStats = $state.raw([]);
  let viewMonth = $state("");
  let slots = $state.raw([]);
  let slotsPlanId = $state(null);
  let bookings = $state.raw([]);
  let monthPhase = $state("idle"); // idle | loading | error | ready
  let monthError = $state("");

  // View
  let roomFilter = $state("both");
  let findText = $state("");
  let showChanges = $state(false);
  let drawerTarget = $state.raw(null);
  let toast = $state.raw(null); // { tone, message, undo? }
  let assigningId = $state(null);
  let startResult = $state.raw(null);
  let statusBusy = $state(false);
  let actionError = $state("");
  let confirmingDelete = $state(false);
  let deletingPlan = $state(false);
  let refill = $state.raw(null); // { source }
  let refillOpen = $state(false);
  let railOpen = $state(false); // phone "Needs attention" row

  // Request form and assign from requests
  let reqPhase = $state("idle"); // idle | loading | off | error | ready
  let reqError = $state("");
  let reqPlanId = $state(null);
  let reqForm = $state.raw(null);
  let reqSlotIds = $state.raw([]);
  let reqRows = $state.raw({ requests: [], picks: [] });
  let formDrawerOpen = $state(false);
  let adjustOpen = $state(false);
  let formAfterAdjust = false; // "Choose exactly what the form offers": open the form drawer once Adjust plan has closed
  let linkCopied = $state(false);
  let assignMode = $state(false);
  let held = $state.raw(null); // { key, name, person, entry }
  let heldVia = $state(""); // drag | select | keyboard
  let dragPos = $state.raw(null); // { x, y } while dragging
  let overId = $state(null); // slot under the pointer, or in focus while someone is held
  let undoStack = $state.raw([]);
  let pending = $state.raw(null); // a drop that needs a decision: { slot, held, decision }
  let pendingBusy = $state(false);
  let assignBusy = $state(false);
  let draftsOpen = $state(false);
  let draftList = $state.raw([]);
  let preview = $state.raw(null);
  let applyingId = $state(null);
  let peopleOpen = $state(false); // phone "People" row
  let phoneDay = $state(new Date().getDay());
  let wide = $state(true); // lg and up: the week tables show
  let xl = $state(true); // xl and up: the People rail sits beside the tables and drag is on
  let touch = $state(false); // a touch screen: hints say tap
  let barEl = $state(null);
  let rootEl = $state(null);
  // Sticky offsets follow the dashboard header above this tab (measured, kept
  // current on resize) and the assign bar's own height.
  let headTop = $state(0);
  let barH = $state(0);
  let confirmingFinal = $state(false);

  const roster = $derived(buildRoster(rosterRows));
  const hasRoster = $derived(roster.formats.length > 0 || roster.instructors.length > 0);
  const sortedPlans = $derived([...plans].sort((a, b) => (a.month < b.month ? -1 : 1)));
  const latest = $derived(sortedPlans[sortedPlans.length - 1] || null);
  const stepMonth = $derived.by(() => {
    if (!latest) return null;
    const after = addMonths(latest.month, 1);
    return after > thisMonth ? after : plans.some((p) => p.month === thisMonth) ? after : thisMonth;
  });
  const navMonths = $derived([...sortedPlans.map((p) => p.month), ...(stepMonth ? [stepMonth] : [])]);
  const navIndex = $derived(navMonths.indexOf(viewMonth));
  const plan = $derived(plans.find((p) => p.month === viewMonth) || null);
  const running = $derived(currentPlan(plans, today));
  const readOnly = $derived(plan?.status === "final");
  // An unplanned month: the latest plan before it keeps running there.
  const runsOn = $derived(plan ? null : [...sortedPlans].reverse().find((p) => p.month < viewMonth) || null);
  const previousPlan = $derived(
    plan ? [...sortedPlans].reverse().find((p) => p.month < plan.month) || null : null,
  );

  const active = $derived(slots.filter((s) => s.active !== false));
  const rooms = $derived(roomFilter === "both" ? CLASS_ROOMS : [roomFilter]);
  const summary = $derived(planSummary(active, hasRoster ? roster : undefined));
  const warningsById = $derived.by(() => {
    const map = new Map();
    if (!plan) return map;
    for (const s of active) {
      const w = slotWarnings(s, { planSlots: active, roster: hasRoster ? roster : undefined, bookings, plan });
      if (w.length) map.set(s.id, w);
    }
    return map;
  });
  const NONE = [];
  const warningsFor = (slot) => warningsById.get(slot.id) || NONE;

  function byTime(a, b) {
    return (
      WEEK_ORDER.indexOf(Number(a.day_of_week)) - WEEK_ORDER.indexOf(Number(b.day_of_week)) ||
      minutesOf(a.start_time) - minutesOf(b.start_time) ||
      CLASS_ROOMS.indexOf(a.room) - CLASS_ROOMS.indexOf(b.room)
    );
  }
  const openSlots = $derived(
    active.filter((s) => rooms.includes(s.room) && !String(s.instructor || "").trim()).sort(byTime),
  );
  const checks = $derived.by(() => {
    const out = [];
    for (const s of [...active].filter((x) => rooms.includes(x.room)).sort(byTime)) {
      (warningsById.get(s.id) || []).forEach((w, i) => out.push({ slot: s, message: w.message, key: `${s.id}-${i}` }));
    }
    return out;
  });
  const railEmpty = $derived(!openSlots.length && !checks.length);
  const checkSlotCount = $derived(new Set(checks.map((c) => c.slot.id)).size);
  // Open-slot suggestions. With answers in, people who asked for the class
  // lead (same order and wording as the slot drawer), then the usual picks.
  const recsFor = (slot) => {
    if (!answerCount) return recommendInstructors({ slot, planSlots: active, roster, typeStats }).recommended;
    const r = recommendWithRequests({ slot, planSlots: active, roster, typeStats, index });
    const asked = r.asked
      .filter((a) => a.person && a.eligible && !a.clash && a.rec)
      .map((a) => ({ ...a.rec, note: askedNote(a) }));
    const keys = new Set(asked.map((a) => nameKey(a.instructor.name)));
    return [...asked, ...r.recommended.filter((x) => !keys.has(nameKey(x.instructor.name)))];
  };
  function askedNote(a) {
    return `Asked for this, ${ordinal(a.rank)} choice · ${a.rec.load} assigned · teaches ${a.rec.teachesNow} now`;
  }

  const knownNames = $derived.by(() => {
    const names = new Map();
    for (const p of roster.instructors) names.set(nameKey(p.name), p.name);
    for (const s of active) for (const n of splitInstructors(s.instructor)) if (!names.has(nameKey(n))) names.set(nameKey(n), n);
    return [...names.values()].sort((a, b) => a.localeCompare(b));
  });
  const findKey = $derived.by(() => {
    const k = nameKey(findText);
    return k && knownNames.some((n) => nameKey(n) === k) ? k : "";
  });
  const findName = $derived(knownNames.find((n) => nameKey(n) === findKey) || "");
  const findCount = $derived(findKey ? (instructorLoad(active).get(findKey) || []).length : 0);

  /* ---------------- requests (derived) ---------------- */

  const reqReady = $derived(reqPhase === "ready" && !!plan && reqPlanId === plan.id);
  const index = $derived(buildRequestIndex({ requests: reqRows.requests, picks: reqRows.picks, roster }));
  const answerCount = $derived(reqReady && reqForm ? reqRows.requests.length : 0);
  const board = $derived(
    reqReady && reqForm ? peopleBoard({ planSlots: active, roster, index }) : { people: [], notAnswered: [] },
  );
  const canAssign = $derived(!readOnly && reqReady && !!reqForm && answerCount > 0);
  const inAssign = $derived(assignMode && canAssign);
  const counts = $derived(askCounts(index));
  const heldStates = $derived(
    held && inAssign ? dropStates({ person: held.person || { name: held.name }, planSlots: active, roster, index }) : null,
  );
  const previewById = $derived(previewMap(preview));
  const slotIndex = $derived(new Map(active.map((s) => [s.id, s])));
  // Phone day tabs: dots on the days with the held person's picks, or with
  // classes the previewed draft changes.
  const heldDays = $derived.by(() => {
    if (preview && previewById?.size) {
      const days = new Set();
      for (const id of previewById.keys()) days.add(Number(slotIndex.get(id)?.day_of_week));
      return days;
    }
    if (!heldStates) return null;
    const days = new Set();
    for (const [id, st] of heldStates) {
      if (st.state === "top" || st.state === "asked") days.add(Number(slotIndex.get(id)?.day_of_week));
    }
    return days;
  });
  // Room tabs: how many of the held person's picks sit in each room, so a
  // room that is not shown still says where their picks are.
  const heldRooms = $derived.by(() => {
    if (!heldStates || preview) return null;
    const out = new Map();
    for (const [id, st] of heldStates) {
      if (st.state !== "top" && st.state !== "asked") continue;
      const room = slotIndex.get(id)?.room;
      if (room) out.set(room, (out.get(room) || 0) + 1);
    }
    return out;
  });
  const roomTabs = $derived(
    ROOM_TABS.map((t) => {
      const n = t.id === "both" ? 0 : heldRooms?.get(t.id) || 0;
      return n ? { ...t, label: `${t.label} · ${plural(n, "pick")}` } : t;
    }),
  );
  // One line for the bar when the held person's picks are in a room that is
  // not shown right now.
  const elsewhere = $derived.by(() => {
    if (!heldRooms || roomFilter === "both") return "";
    const hidden = CLASS_ROOMS.filter((r) => r !== roomFilter && heldRooms.get(r));
    if (!hidden.length) return "";
    const n = hidden.reduce((sum, r) => sum + heldRooms.get(r), 0);
    return `${n === 1 ? "1 of their picks is" : `${n} of their picks are`} in ${hidden.map((r) => ROOM_SHORT[r]).join(" and ")}, not shown. Switch rooms above or pick Both rooms.`;
  });
  const overInfo = $derived.by(() => {
    if (!held || !overId || !heldStates) return null;
    const slot = slotIndex.get(overId);
    const st = heldStates.get(overId);
    if (!slot || !st) return null;
    const who = String(slot.instructor || "").trim();
    let reason = st.reason;
    if ((st.state === "top" || st.state === "asked" || st.state === "fine") && who) reason = `${reason}. ${who} teaches it now`;
    return { label: slotLabel(slot), reason, blocked: st.state === "clash" };
  });
  const NO_EXTRAS = null;
  function extrasFor(slot) {
    return {
      asked: counts.get(slot.id) || 0,
      showAsked: inAssign && !preview,
      drop: heldStates ? heldStates.get(slot.id) || null : null,
      target: !!held && overId === slot.id && heldVia === "drag",
      proposed: previewById.get(slot.id) || null,
    };
  }
  const cellExtras = $derived(inAssign || preview ? extrasFor : NO_EXTRAS);
  const cellPick = $derived(held ? pickSlot : preview ? () => {} : null);

  /* ---------------- loading ---------------- */

  // The tables arrive with a database update; until then say so calmly.
  const MISSING_TABLE = new Set(["42P01", "PGRST205"]);

  let seq = 0;
  async function loadAll({ quiet = false } = {}) {
    const mine = ++seq;
    if (!quiet) phase = "loading";
    loadError = "";
    const [p, r, t, h] = await Promise.all([loadPlans(supabase), loadRosterRows(supabase), loadTypeStats(supabase), loadHistoryRooms(supabase)]);
    if (mine !== seq) return;
    if (MISSING_TABLE.has(p.code) || MISSING_TABLE.has(r.code)) {
      phase = "off";
      return;
    }
    if (p.error || r.error) {
      loadError = p.error || r.error;
      if (!quiet || phase !== "ready") phase = "error";
      return;
    }
    plans = p.data;
    // history: what the room rule reads (null before the rooms update).
    rosterRows = { ...r.data, history: h.data };
    typeStats = t.data;
    if (!viewMonth || !navMonthsFor(p.data).includes(viewMonth)) viewMonth = defaultMonth(p.data);
    phase = "ready";
    await loadMonth({ quiet, token: mine });
  }

  function navMonthsFor(list) {
    const sorted = [...list].map((x) => x.month).sort();
    if (!sorted.length) return [];
    const after = addMonths(sorted[sorted.length - 1], 1);
    const step = after > thisMonth || sorted.includes(thisMonth) ? after : thisMonth;
    return [...sorted, step];
  }

  function defaultMonth(list) {
    const months = navMonthsFor(list);
    if (!months.length) return "";
    const next = nextPlanMonth(today);
    if (months.includes(next)) return next;
    return currentPlan(list, today)?.month || months[months.length - 1];
  }

  let monthSeq = 0;
  async function loadMonth({ quiet = false, token = null } = {}) {
    const mine = ++monthSeq;
    const target = plans.find((p) => p.month === viewMonth) || null;
    loadReq(target, { quiet });
    if (!target) {
      slots = [];
      slotsPlanId = null;
      bookings = [];
      monthPhase = "ready";
      return;
    }
    if (!quiet || slotsPlanId !== target.id) monthPhase = "loading";
    monthError = "";
    const [s, b] = await Promise.all([loadPlanSlots(supabase, target.id), loadMonthBookings(supabase, target.month)]);
    if (mine !== monthSeq || (token !== null && token !== seq)) return;
    if (s.error) {
      monthError = s.error;
      monthPhase = "error";
      return;
    }
    slots = s.data;
    slotsPlanId = target.id;
    bookings = b.error ? [] : b.data;
    monthPhase = "ready";
  }

  // The month's request form and its answers. Never blocks the canvas: a
  // database without the class requests update reads as "off".
  let reqSeq = 0;
  async function loadReq(target, { quiet = false } = {}) {
    const mine = ++reqSeq;
    if (!target) {
      reqPhase = "idle";
      reqPlanId = null;
      reqForm = null;
      reqSlotIds = [];
      reqRows = { requests: [], picks: [] };
      return;
    }
    if (!quiet || reqPlanId !== target.id) {
      reqPhase = "loading";
      if (reqPlanId !== target.id) {
        reqForm = null;
        reqRows = { requests: [], picks: [] };
      }
    }
    reqError = "";
    const f = await loadRequestForm(supabase, target.id);
    if (mine !== reqSeq) return;
    if (isNotSetUp(f.code)) {
      reqPhase = "off";
      reqPlanId = target.id;
      reqForm = null;
      return;
    }
    if (f.error) {
      reqError = f.error;
      reqPhase = "error";
      return;
    }
    let rowsOut = { requests: [], picks: [] };
    if (f.data) {
      const r = await loadRequests(supabase, f.data.form.id);
      if (mine !== reqSeq) return;
      if (r.error) {
        reqError = r.error;
        reqPhase = isNotSetUp(r.code) ? "off" : "error";
        return;
      }
      rowsOut = r.data;
    }
    reqForm = f.data ? f.data.form : null;
    reqSlotIds = f.data ? f.data.slotIds : [];
    reqRows = rowsOut;
    reqPlanId = target.id;
    reqPhase = "ready";
  }

  function retryReq() {
    loadReq(plans.find((p) => p.month === viewMonth) || null);
  }

  onMount(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const mqXl = window.matchMedia("(min-width: 1280px)");
    const mqTouch = window.matchMedia("(any-pointer: coarse)");
    const read = () => {
      wide = mq.matches;
      xl = mqXl.matches;
      touch = mqTouch.matches || navigator.maxTouchPoints > 0;
    };
    read();
    const onChange = () => {
      read();
      if (dragPos) cancelDrag();
    };
    for (const m of [mq, mqXl, mqTouch]) m.addEventListener("change", onChange);
    loadAll();
    return () => {
      for (const m of [mq, mqXl, mqTouch]) m.removeEventListener("change", onChange);
    };
  });

  // The nearest sticky header above this tab (the dashboard's): its stuck
  // bottom edge is where our sticky rows start.
  function findStickyHeader(el) {
    for (let node = el; node?.parentElement; node = node.parentElement) {
      for (const sib of node.parentElement.children) {
        if (sib === node || sib.tagName !== "HEADER") continue;
        const pos = getComputedStyle(sib).position;
        if (pos === "sticky" || pos === "fixed") return sib;
      }
    }
    return null;
  }
  $effect(() => {
    if (!rootEl) return;
    const header = findStickyHeader(rootEl);
    const measure = () => {
      if (!header) {
        headTop = 0;
        return;
      }
      const top = parseFloat(getComputedStyle(header).top) || 0;
      headTop = Math.max(0, Math.round(top + header.getBoundingClientRect().height));
    };
    measure();
    const ro = header && typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    ro?.observe(header);
    window.addEventListener("resize", measure);
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", measure);
    };
  });
  $effect(() => {
    if (!barEl) {
      barH = 0;
      return;
    }
    const measure = () => (barH = Math.round(barEl.getBoundingClientRect().height));
    measure();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    ro?.observe(barEl);
    return () => ro?.disconnect();
  });

  // Escape leaves a draft preview the same way Cancel does.
  $effect(() => {
    if (!preview || !inAssign) return;
    const onKey = (event) => {
      if (event.key !== "Escape" || applyingId) return;
      if (document.querySelector("dialog[open]")) return;
      event.preventDefault();
      preview = null;
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // Escape puts down whoever is picked up (a drag handles its own Escape).
  $effect(() => {
    if (!held) return;
    const onKey = (event) => {
      if (event.key !== "Escape" || pending || dragPos) return;
      if (document.querySelector("dialog[open]")) return;
      event.preventDefault();
      putDown({ focusPerson: true });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // Leaving the mode (or the plan going final) drops everything in hand.
  $effect(() => {
    if (inAssign) return;
    untrack(() => {
      if (held) held = null;
      if (preview) preview = null;
      dragPos = null;
      overId = null;
    });
  });

  // From the Class Requests tab: open a month in assign mode.
  let seenAssignRequest = untrack(() => assignRequest?.n ?? 0);
  $effect(() => {
    const req = assignRequest;
    untrack(() => {
      if (!req || req.n === seenAssignRequest) return;
      seenAssignRequest = req.n;
      if (req.month && req.month !== viewMonth) goMonth(req.month);
      if (req.openForm) {
        formDrawerOpen = true;
        return;
      }
      assignMode = true;
      preview = null;
    });
  });

  let seenVersion = untrack(() => dataVersion);
  $effect(() => {
    const v = dataVersion;
    untrack(() => {
      if (v === seenVersion) return;
      seenVersion = v;
      loadAll({ quiet: true });
    });
  });

  function goMonth(m) {
    if (!m || m === viewMonth) return;
    viewMonth = m;
    findText = "";
    actionError = "";
    held = null;
    preview = null;
    undoStack = [];
    assignMode = false;
    loadMonth();
  }

  /* ---------------- writes ---------------- */

  function changed() {
    onChanged();
  }

  function putSlot(row) {
    const i = slots.findIndex((s) => s.id === row.id);
    slots = i === -1 ? [...slots, row] : slots.map((s) => (s.id === row.id ? row : s));
  }

  let toastTimer = null;
  function showToast(next) {
    toast = next;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (toast = null), 12000);
  }

  async function assign(slot, name) {
    if (!plan || assigningId) return;
    assigningId = slot.id;
    actionError = "";
    const prev = slot.instructor || null;
    const res = await savePlanSlot(supabase, plan.id, { ...slot, instructor: name });
    assigningId = null;
    if (res.error) {
      actionError = res.error;
      return;
    }
    putSlot(res.data);
    showToast({
      tone: "success",
      message: `${name} now has ${slotLabel(res.data)}.`,
      undo: () => undoAssign(res.data, prev),
    });
    changed();
  }

  async function undoAssign(slot, prevInstructor) {
    toast = null;
    const res = await savePlanSlot(supabase, plan.id, { ...slot, instructor: prevInstructor });
    if (res.error) {
      actionError = res.error;
      return;
    }
    putSlot(res.data);
    changed();
  }

  function openSlot(slot) {
    drawerTarget = { slot };
  }
  function addSlot({ room, day_of_week, start_time }) {
    drawerTarget = { slot: { room, day_of_week, start_time, class_type: "", instructor: null, duration_minutes: 60 } };
  }

  function handleSaved(row, prev) {
    putSlot(row);
    showToast({ tone: "success", message: prev ? `Saved ${slotLabel(row)}.` : `Added ${slotLabel(row)}.` });
    changed();
  }
  function handleDeleted(id) {
    const gone = slots.find((s) => s.id === id);
    slots = slots.filter((s) => s.id !== id);
    showToast({ tone: "success", message: gone ? `Removed ${slotLabel(gone)}.` : "Class removed." });
    changed();
  }

  async function setStatus(status) {
    if (!plan || statusBusy) return { error: null };
    statusBusy = true;
    actionError = "";
    const res = await setPlanStatus(supabase, plan.id, status);
    statusBusy = false;
    if (res.error) {
      actionError = res.error;
      return res;
    }
    plans = plans.map((p) => (p.id === res.data.id ? res.data : p));
    showToast({
      tone: "success",
      message: status === "final" ? `${monthLabel(plan.month)} is final.` : `${monthLabel(plan.month)} is open for changes again.`,
    });
    changed();
    return res;
  }

  // Mark final asks once, naming what is unfinished, and closes an open
  // request form in the same step. Back to draft never reopens the form.
  const formOpenNow = $derived(reqReady && !!reqForm && formState(reqForm, today) === "open");
  const finalMessage = $derived.by(() => {
    if (!plan) return "";
    const open = summary.open;
    const toCheck = warningsById.size;
    const parts = [];
    if (open || toCheck) {
      const a = open ? `${plural(open, "class", "classes")} ${open === 1 ? "has" : "have"} no instructor` : "";
      const b = toCheck ? `${plural(toCheck, "class", "classes")} ${toCheck === 1 ? "needs" : "need"} checking` : "";
      parts.push(`${[a, b].filter(Boolean).join(" and ")}.`.replace(/^./, (c) => c.toUpperCase()));
    }
    if (formOpenNow) parts.push("The request form closes too, so no more answers come in.");
    parts.push("You can reopen the plan later.");
    return parts.join(" ");
  });
  async function markFinal() {
    if (!plan || statusBusy) return;
    const closeForm = formOpenNow ? reqForm : null;
    const label = monthLabel(plan.month);
    const planId = plan.id;
    const res = await setStatus("final");
    confirmingFinal = false;
    if (res.error || !closeForm) return;
    const f = await saveRequestForm(supabase, {
      planId,
      slotIds: null,
      closesOn: closeForm.closes_on,
      message: closeForm.message,
      status: "closed",
      runsThrough: closeForm.runs_through || null,
    });
    if (f.error) {
      actionError = `${label} is final, but its request form is still open. ${f.error}`;
      return;
    }
    if (reqPlanId === planId) reqForm = f.data;
    showToast({ tone: "success", message: `${label} is final and its request form is closed.` });
    changed();
  }

  async function removePlan() {
    if (!plan || deletingPlan) return;
    deletingPlan = true;
    const label = monthLabel(plan.month);
    const res = await deletePlan(supabase, plan.id);
    deletingPlan = false;
    confirmingDelete = false;
    if (res.error) {
      actionError = res.error;
      return;
    }
    viewMonth = "";
    showToast({ tone: "success", message: `The ${label} plan is deleted.` });
    await loadAll({ quiet: true });
    changed();
  }

  function downloadCsv() {
    if (!plan) return;
    const blob = new Blob([planToCsv(slots)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `lsp-schedule-${plan.month.slice(0, 7)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function openRefill(source) {
    refill = { source, key: Date.now() };
    refillOpen = true;
  }

  async function handleStarted(result) {
    refillOpen = false;
    startResult = result;
    viewMonth = result.month;
    findText = "";
    await loadAll({ quiet: phase === "ready" });
    changed();
  }

  /* ---------------- request form ---------------- */

  function handleFormSaved({ form, slotIds }) {
    reqForm = form;
    reqSlotIds = slotIds;
    reqPlanId = plan?.id ?? reqPlanId;
    reqPhase = "ready";
    // Taking classes off the offer clears their picks on the server.
    loadReq(plan, { quiet: true });
    changed();
  }

  // Adjust plan changed the plan or the form: reload both quietly.
  async function refreshAfterAdjust() {
    await loadMonth({ quiet: true });
    changed();
  }
  function chooseOfferFromAdjust() {
    formAfterAdjust = true;
    adjustOpen = false;
  }
  function adjustClosed() {
    if (formAfterAdjust) {
      formAfterAdjust = false;
      formDrawerOpen = true;
    }
  }

  async function copyLink() {
    if (!plan) return;
    const ok = await copyText(formShareLink(plan.month, window.location.origin));
    if (!ok) {
      formDrawerOpen = true;
      return;
    }
    linkCopied = true;
    setTimeout(() => (linkCopied = false), 2500);
  }

  /* ---------------- assign from requests ---------------- */

  function enterAssign() {
    assignMode = true;
    held = null;
    preview = null;
    roomFilter = "both";
    findText = "";
  }
  function exitAssign() {
    assignMode = false;
    held = null;
    preview = null;
  }

  function personButton(key) {
    return document.querySelector(`[data-person-key="${CSS.escape(key)}"]`);
  }
  function cellFor(id) {
    return [...document.querySelectorAll(`[data-drop-slot="${CSS.escape(id)}"]`)].find((el) => el.offsetParent !== null) || null;
  }

  async function selectPerson(h, { keyboard = false } = {}) {
    if (preview) return;
    if (held && held.key === h.key) {
      putDown({ focusPerson: keyboard });
      return;
    }
    held = h;
    heldVia = keyboard ? "keyboard" : "select";
    overId = null;
    if (!xl) peopleOpen = false;
    if (!wide) {
      // Show the day of their best open pick, else their best pick not yet theirs.
      const picks = h.entry?.picks || [];
      const pick = picks.find((p) => p.state === "open") || picks.find((p) => p.state !== "theirs");
      if (pick) phoneDay = Number(pick.slot.day_of_week);
    }
    if (keyboard || !xl) {
      await tick();
      const best = [...(heldStates || [])]
        .filter(([, st]) => st.state === "top" || st.state === "asked")
        .sort((a, b) => a[1].rank - b[1].rank)
        .map(([id]) => cellFor(id))
        .find(Boolean);
      if (keyboard && best) {
        best.focus();
        overId = best.getAttribute("data-drop-slot");
      }
      // Phones switch to the day of their best pick: bring it into view when
      // it is not on screen already. Wider screens stay where the manager is.
      if (!wide && best && !inView(best)) best.scrollIntoView({ block: "center", behavior: "smooth" });
    }
  }

  function inView(el) {
    const r = el.getBoundingClientRect();
    return r.top >= headTop + barH && r.bottom <= window.innerHeight;
  }

  function putDown({ focusPerson = false } = {}) {
    const key = held?.key;
    held = null;
    overId = null;
    dragPos = null;
    if (focusPerson && key) tick().then(() => personButton(key)?.focus());
  }

  let dragHandle = null;
  function startDrag(event, h, markDragged) {
    if (!inAssign || preview || !xl || pending) return;
    dragHandle = trackDrag(event, {
      topInset: () => (barEl ? Math.max(0, barEl.getBoundingClientRect().bottom) : 0),
      onStart: (pos) => {
        markDragged();
        held = h;
        heldVia = "drag";
        dragPos = pos;
      },
      onMove: (pos, id) => {
        dragPos = pos;
        overId = id;
      },
      onDrop: (pos, id) => {
        dragPos = null;
        dragHandle = null;
        const slot = id ? slotIndex.get(id) : null;
        if (slot) placeOn(slot, h);
        else putDown();
      },
      onCancel: () => {
        dragHandle = null;
        putDown();
      },
    });
  }
  function cancelDrag() {
    dragHandle?.stop();
    dragHandle = null;
    putDown();
  }

  function pickSlot(slot) {
    if (!held || preview) return;
    placeOn(slot, held);
  }

  function placeOn(slot, h) {
    if (!plan || assignBusy || readOnly) return;
    const states = held?.key === h.key && heldStates
      ? heldStates
      : dropStates({ person: h.person || { name: h.name }, planSlots: active, roster, index });
    const drop = states.get(slot.id) || null;
    const decision = dropDecision({ slot, person: h.person, drop, roster });
    const viaKeyboard = heldVia === "keyboard";
    if (decision.kind === "theirs") {
      showToast({ tone: "info", message: `${h.name} already teaches ${slotLabel(slot)}.` });
      putDown({ focusPerson: viaKeyboard });
      return;
    }
    if (decision.kind === "clash") {
      showToast({ tone: "warning", message: `${h.name} cannot take ${slotLabel(slot)}. ${decision.reason}.` });
      if (heldVia === "drag") putDown();
      return;
    }
    if (decision.kind === "assign") {
      runAssign(slot, h, { viaKeyboard });
      return;
    }
    held = h;
    pending = { slot, held: h, decision, viaKeyboard };
  }

  const pendingFormat = $derived(
    pending ? roster.formatByName?.get(nameKey(pending.slot.class_type))?.name || String(pending.slot.class_type || "").trim() : "",
  );
  const pendingChoices = $derived.by(() => {
    if (!pending || pending.decision.kind !== "unchecked") return [];
    const verb = pending.decision.replacing ? "Replace" : "Assign";
    return pending.decision.canCheckOff
      ? [
          { id: "check", label: `${verb} and check off`, variant: "primary" },
          { id: "only", label: `${verb} only` },
        ]
      : [{ id: "only", label: `${verb} only`, variant: "primary" }];
  });
  const pendingMessage = $derived.by(() => {
    if (!pending || pending.decision.kind !== "unchecked") return "";
    const h = pending.held;
    const parts = [];
    if (!h.person) parts.push(`${h.name} is not on the instructor list yet, so no formats are checked off for them. Add them to the roster from Class Requests.`);
    else if (pending.decision.canCheckOff) parts.push(`${h.name} is not checked off for ${pendingFormat}. Checking them off means they can teach it from now on.`);
    else parts.push(`${pending.decision.reason}.`);
    if (pending.decision.replacing) parts.push(`${pending.decision.from} teaches ${slotLabel(pending.slot)} now and would come off it.`);
    return parts.join(" ");
  });

  async function resolvePending(choice) {
    if (!pending) return;
    const { slot, held: h, viaKeyboard } = pending;
    pendingBusy = true;
    await runAssign(slot, h, { checkOff: choice === "check", viaKeyboard });
    pendingBusy = false;
    pending = null;
  }
  function cancelPending() {
    if (pendingBusy) return;
    const via = pending?.viaKeyboard;
    pending = null;
    putDown({ focusPerson: via });
  }

  async function runAssign(slot, h, { checkOff = false, viaKeyboard = false } = {}) {
    assignBusy = true;
    actionError = "";
    let checked = "";
    if (checkOff && h.person) {
      const format = roster.formatByName?.get(nameKey(slot.class_type));
      if (format) {
        const e = await setEligibility(supabase, h.person.id, format.id, true);
        if (e.error) {
          assignBusy = false;
          actionError = e.error;
          return;
        }
        rosterRows = { ...rosterRows, links: [...(rosterRows.links || []), { instructor_id: h.person.id, format_id: format.id }] };
        checked = format.name;
      }
    }
    const res = await assignSlots(supabase, plan.id, [{ slot_id: slot.id, instructor: h.name }]);
    assignBusy = false;
    if (res.error) {
      actionError = res.error;
      putDown({ focusPerson: viaKeyboard });
      return;
    }
    slots = applyAssignments(slots, [{ slot_id: slot.id, instructor: h.name }]);
    const from = String(slot.instructor || "").trim();
    const label = `${h.name} on ${slotLabel(slot)}`;
    undoStack = pushUndo(undoStack, { label, previous: res.data });
    showToast({
      tone: "success",
      message: `${h.name} now teaches ${slotLabel(slot)}${from ? ` instead of ${from}` : ""}.${checked ? ` ${firstName(h.name)} is checked off for ${checked} now.` : ""}`,
      undo: undoLast,
    });
    putDown({ focusPerson: viaKeyboard });
    changed();
  }

  async function undoLast() {
    const entry = undoStack[undoStack.length - 1];
    if (!entry || !plan || assignBusy) return;
    toast = null;
    assignBusy = true;
    const res = await assignSlots(supabase, plan.id, entry.previous);
    assignBusy = false;
    if (res.error) {
      actionError = res.error;
      return;
    }
    slots = applyAssignments(slots, entry.previous);
    undoStack = undoStack.slice(0, -1);
    showToast({ tone: "info", message: `Undone: ${entry.label}.` });
    changed();
  }

  function openDrafts() {
    if (!inAssign) return;
    held = null;
    draftList = draftOptions({ planSlots: active, roster, index, typeStats });
    draftsOpen = true;
  }
  function previewDraft(d) {
    toast = null;
    preview = d;
    held = null;
    draftsOpen = false;
  }
  function backToOptions() {
    preview = null;
    openDrafts();
  }
  async function applyDraft(d) {
    if (!plan || applyingId || !d?.assignments?.length) return;
    applyingId = d.id;
    actionError = "";
    const res = await assignSlots(supabase, plan.id, d.assignments);
    applyingId = null;
    if (res.error) {
      actionError = res.error;
      draftsOpen = false;
      return;
    }
    slots = applyAssignments(slots, d.assignments);
    undoStack = pushUndo(undoStack, { label: `“${d.title}”, ${plural(d.assignments.length, "class", "classes")}`, previous: res.data });
    draftsOpen = false;
    preview = null;
    showToast({
      tone: "success",
      message: `Applied “${d.title}”: ${plural(d.assignments.length, "class", "classes")} changed.`,
      undo: undoLast,
    });
    changed();
  }

  // Keyboard path: Tab moves through the cells; the bar names the one in focus.
  function trackFocus(event) {
    if (!held || heldVia === "drag") return;
    const id = event.target?.closest?.("[data-drop-slot]")?.getAttribute("data-drop-slot");
    if (id) overId = id;
  }

  const menuItems = $derived.by(() => {
    if (!plan) return [];
    const items = [];
    if (!readOnly) {
      items.push({ id: "upload", label: "Replace from an upload", icon: FileUp, onSelect: () => openRefill("upload") });
      if (previousPlan) {
        items.push({
          id: "copy",
          label: `Start over from ${monthLabel(previousPlan.month)}`,
          icon: CopyPlus,
          onSelect: () => openRefill("copy"),
        });
      }
    }
    items.push({ id: "csv", label: "Download CSV", icon: Download, onSelect: downloadCsv });
    if (!readOnly) {
      items.push({ id: "delete", label: "Delete plan", icon: Trash2, danger: true, separator: true, onSelect: () => (confirmingDelete = true) });
    }
    return items;
  });

  const summaryParts = $derived.by(() => {
    if (!plan) return [];
    const parts = [`${plural(summary.total, "class", "classes")} a week`, `${summary.open} open`, `${checkSlotCount} to check`, `${plural(summary.instructors, "instructor")} teaching`];
    if (summary.undecided) parts.push(`${summary.undecided} with the format to decide`);
    if (summary.changed) parts.push(`${plural(summary.changed, "change")} since it started`);
    return parts;
  });

  const resultLines = $derived.by(() => {
    const r = startResult;
    if (!r) return [];
    const lines = [];
    if (r.roster) {
      lines.push(
        `Roster: ${plural(r.roster.instructors_added, "new instructor")}, ${plural(r.roster.formats_added, "new format")} and ${plural(r.roster.checks_added, "format check mark")}.`,
      );
    }
    if (r.alsoCurrent) lines.push(`${monthLabel(r.alsoCurrent.month)} was saved too, with ${plural(r.alsoCurrent.created, "class", "classes")}.`);
    if (r.history) lines.push(`${plural(r.history.sent, "past session")} went to history.`);
    return lines;
  });
</script>

<div
  class="space-y-5"
  bind:this={rootEl}
  style={`--sched-top: ${headTop}px; --sched-bar: ${inAssign ? barH : 0}px`}
  data-sticky-days
>
  {#if phase === "loading"}
    <div class="space-y-3" aria-busy="true" aria-label="Loading the schedule">
      <Skeleton variant="text" class="h-8 w-64" />
      <Skeleton variant="text" class="w-96 max-w-full" />
      <div class="grid gap-5 pt-3 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <SkeletonCard lines={9} class="min-h-80" />
        <SkeletonCard lines={5} />
      </div>
    </div>
  {:else if phase === "off"}
    <p class="rounded-card border border-ink/8 bg-white px-4 py-3.5 text-sm text-ink/75 shadow-card">
      The schedule builder is not switched on yet. It needs a database update.
    </p>
  {:else if phase === "error"}
    <Banner tone="error" message={loadError} onRetry={() => loadAll()} />
  {:else if !plans.length}
    <!-- First run: nothing planned yet. -->
    <section class="rounded-card border border-ink/8 bg-white p-5 shadow-card md:p-7" aria-labelledby="schedule-first-title">
      <h3 id="schedule-first-title" class="text-xl font-bold text-ink">Plan the class schedule</h3>
      <p class="mt-1.5 max-w-2xl text-sm leading-6 text-ink/70">
        Each month gets a weekly timetable for La Villita and Gage Park. Start from what is running now in MarianaTek, then fill open slots and fix anything flagged.
      </p>
      {#if startResult === null && plans.length === 0}
        <div class="mt-6 border-t border-ink/8 pt-6">
          <ScheduleStartPanel
            {supabase}
            mode="start"
            {plans}
            {rosterRows}
            monthChoices={[thisMonth, addMonths(thisMonth, 1), addMonths(thisMonth, 2)]}
            initialSource="upload"
            onDone={handleStarted}
          />
        </div>
      {/if}
    </section>
  {:else}
    <!-- Header -->
    <div class="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
      <div class="min-w-0">
        <div class="flex items-center gap-1.5">
          <Button
            variant="ghost"
            size="sm"
            iconOnly
            icon={ChevronLeft}
            label={navIndex > 0 ? `Previous month, ${monthLabel(navMonths[navIndex - 1])}` : "No earlier month"}
            disabled={navIndex <= 0}
            onclick={() => goMonth(navMonths[navIndex - 1])}
          />
          <h3 class="min-w-[11.5rem] text-center text-2xl font-bold tabular-nums text-ink" aria-live="polite">{monthLabel(viewMonth)}</h3>
          <Button
            variant="ghost"
            size="sm"
            iconOnly
            icon={ChevronRight}
            label={navIndex < navMonths.length - 1 ? `Next month, ${monthLabel(navMonths[navIndex + 1])}` : "No later month"}
            disabled={navIndex >= navMonths.length - 1}
            onclick={() => goMonth(navMonths[navIndex + 1])}
          />
          <span class="ml-2">
            {#if plan}
              <Badge tone={plan.status === "final" ? "teal" : "gold"} size="xs">{plan.status === "final" ? "Final" : "Draft"}</Badge>
            {:else}
              <Badge tone="neutral" size="xs">Not started</Badge>
            {/if}
          </span>
        </div>
        {#if plan}
          <p class="mt-1 pl-1 text-sm text-ink/65">
            {sourceLine(plan)}{#if running?.id === plan.id}<span class="text-ink/40" aria-hidden="true">{" · "}</span><span class="font-medium text-ink/80">Running now</span>{/if}
          </p>
        {/if}
      </div>
      {#if plan}
        <div class="flex shrink-0 flex-wrap items-center gap-2">
          {#if readOnly}
            <Button variant="secondary" icon={LockOpen} loading={statusBusy} onclick={() => setStatus("draft")}>Reopen</Button>
          {:else}
            <Button variant="primary" loading={statusBusy} onclick={() => (confirmingFinal = true)}>Mark final</Button>
          {/if}
          <ScheduleMoreMenu items={menuItems} />
        </div>
      {/if}
    </div>

    {#if actionError}
      <Banner tone="error" message={actionError} onDismiss={() => (actionError = "")} />
    {/if}

    {#if startResult && plan && startResult.month === plan.month}
      <section class="rounded-card border border-green-200 bg-green-50/70 px-4 py-3.5 text-sm text-green-900" aria-label="What was created" role="status">
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0 space-y-1 leading-5">
            <p class="font-semibold">
              {monthLabel(startResult.month)} is ready with {plural(startResult.created, "class", "classes")}.
            </p>
            {#each resultLines as line, i (i)}
              <p>{line}</p>
            {/each}
            {#if startResult.skipped.length}
              <p class="pt-1 font-semibold text-amber-900">Left out ({startResult.skipped.length}):</p>
              <ul class="space-y-0.5 text-amber-900">
                {#each startResult.skipped as s, i (i)}
                  <li>{slotLabel(s)} · {s.class_type}: {s.reason}</li>
                {/each}
              </ul>
            {/if}
            {#if startResult.historyError}
              <p class="text-amber-900">The plan is saved, but the past sessions did not go to history: {startResult.historyError}</p>
            {/if}
          </div>
          <button
            type="button"
            class="-m-1 grid h-7 w-7 shrink-0 place-items-center rounded text-green-900/60 hover:text-green-900"
            aria-label="Dismiss"
            onclick={() => (startResult = null)}
          >
            <X class="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </section>
    {/if}

    {#if !plan}
      <!-- An unplanned month: start it here. -->
      <section class="rounded-card border border-ink/8 bg-white p-5 shadow-card md:p-6" aria-label={`Start ${monthLabel(viewMonth)}`}>
        <p class="mb-5 max-w-2xl text-sm leading-6 text-ink/70">
          There is no plan for {monthLabel(viewMonth)} yet. {latest ? `Copying ${monthLabel(latest.month)} is the quickest start. An upload picks up changes made in MarianaTek since then.` : "Start it from an upload, or blank."}
          {#if runsOn}
            <span class="mt-2 block font-medium text-ink/85">If you do nothing, the {monthLabel(runsOn.month)} schedule keeps running until a newer plan is started.</span>
          {/if}
        </p>
        <ScheduleStartPanel {supabase} mode="start" {plans} {rosterRows} month={viewMonth} onDone={handleStarted} />
      </section>
    {:else if monthPhase === "loading"}
      <div class="grid gap-5 xl:grid-cols-[minmax(0,1fr)_20rem]" aria-busy="true">
        <SkeletonCard lines={10} class="min-h-96" />
        <SkeletonCard lines={5} />
      </div>
    {:else if monthPhase === "error"}
      <Banner tone="error" message={monthError} onRetry={() => loadMonth()} />
    {:else}
      <p class="text-sm tabular-nums text-ink/75">{summaryParts.join(" · ")}</p>

      {#if !inAssign}
        <ScheduleRequestStrip
          phase={reqReady || reqPhase === "off" || reqPhase === "error" ? reqPhase : "loading"}
          error={reqError}
          form={reqForm}
          offered={reqSlotIds.length}
          answers={answerCount}
          notAnswered={board.notAnswered.length}
          {today}
          month={plan.month}
          {readOnly}
          copied={linkCopied}
          onOpenForm={() => (formDrawerOpen = true)}
          onCopyLink={copyLink}
          onAssign={enterAssign}
          onShowAnswers={() => onShowAnswers(plan.month)}
          onAdjust={() => (adjustOpen = true)}
          onRetry={retryReq}
        />
      {/if}

      <!-- Tools -->
      <div class="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center">
        <Tabs tabs={roomTabs} bind:active={roomFilter} variant="segmented" label="Rooms shown" hasPanels={false} />
        {#if !inAssign}
        <div class="relative w-full md:w-72">
          <label for="schedule-find" class="sr-only">Find an instructor</label>
          <input
            id="schedule-find"
            class="input pr-9"
            type="text"
            list="schedule-find-names"
            placeholder="Find an instructor"
            autocomplete="off"
            bind:value={findText}
          />
          <datalist id="schedule-find-names">
            {#each knownNames as n (n)}
              <option value={n}></option>
            {/each}
          </datalist>
          {#if findText}
            <button
              type="button"
              class="absolute right-1.5 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded text-ink/50 hover:text-ink"
              aria-label="Clear the instructor search"
              onclick={() => (findText = "")}
            >
              <X class="h-4 w-4" aria-hidden="true" />
            </button>
          {/if}
        </div>
        <label class="inline-flex min-h-10 cursor-pointer items-center gap-2.5 text-sm font-medium text-ink/80 md:ml-auto">
          <span class="relative inline-flex h-5 w-9 shrink-0 items-center">
            <input type="checkbox" role="switch" class="peer sr-only" bind:checked={showChanges} />
            <span class="absolute inset-0 rounded-full bg-ink/15 transition-colors peer-checked:bg-accent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent"></span>
            <span class="absolute left-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform peer-checked:translate-x-4"></span>
          </span>
          Show changes
        </label>
        {/if}
      </div>
      {#if findKey}
        <p class="-mt-1 text-sm text-ink/75" role="status">
          <span class="font-semibold text-ink">{findName}</span>
          {findCount ? `teaches ${findCount} a week` : "has no classes in this plan"}.
        </p>
      {/if}

      {#if toast && !inAssign}
        <Banner
          tone={toast.tone}
          message={toast.message}
          onRetry={toast.undo || null}
          retryLabel="Undo"
          onDismiss={() => (toast = null)}
        />
      {/if}

      {#snippet assignBar()}
        <div class="sticky z-[15] -mt-2 space-y-2 bg-canvas pb-1 pt-2" style={`top: ${headTop}px`} bind:this={barEl}>
          <ScheduleAssignBar
            {held}
            canDrag={xl}
            {touch}
            dayDots={!wide}
            target={overInfo}
            note={elsewhere}
            {preview}
            undoLabel={undoStack.length ? undoStack[undoStack.length - 1].label : ""}
            busy={assignBusy}
            applying={!!applyingId}
            onDrafts={openDrafts}
            onUndo={undoLast}
            onDone={exitAssign}
            onPutDown={() => putDown({ focusPerson: heldVia === "keyboard" })}
            onApplyPreview={() => applyDraft(preview)}
            onCancelPreview={() => (preview = null)}
            onBackToOptions={backToOptions}
          />
          {#if !xl}
            <!-- Below xl: one People row under the bar. The list opens over the
                 timetable, scrolls inside itself and closes once someone is picked. -->
            <div class="relative" aria-label="People who answered" role="group">
              <div class="border border-ink/8 bg-white shadow-card {peopleOpen ? 'rounded-t-card' : 'rounded-card'}">
                <button
                  type="button"
                  class="flex min-h-12 w-full items-center justify-between gap-3 px-4 py-2 text-left"
                  aria-expanded={peopleOpen}
                  aria-controls="people-phone"
                  onclick={() => (peopleOpen = !peopleOpen)}
                >
                  <span class="min-w-0">
                    <span class="block text-sm font-bold text-ink">People</span>
                    <span class="block truncate text-[13px] tabular-nums text-ink/70">
                      {board.people.filter((p) => p.status === "nothing").length} with nothing yet · {plural(board.people.length, "answer")}
                    </span>
                  </span>
                  <span class="inline-flex shrink-0 items-center gap-1 text-[13px] font-semibold text-accent-strong">
                    {peopleOpen ? "Hide" : "Show"}
                    <ChevronDown class="h-4 w-4 transition-transform {peopleOpen ? 'rotate-180' : ''}" aria-hidden="true" />
                  </span>
                </button>
              </div>
              {#if peopleOpen}
                <div
                  id="people-phone"
                  class="absolute inset-x-0 top-full flex flex-col rounded-b-card border border-t-0 border-ink/8 bg-white shadow-pop"
                  style={`max-height: max(16rem, calc(100dvh - ${headTop + barH}px - 0.75rem))`}
                  data-people-list
                >
                  <div class="flex min-h-0 flex-1 flex-col border-t border-ink/8">
                    <SchedulePeopleRail
                      bare
                      people={board.people}
                      notAnswered={board.notAnswered}
                      {roster}
                      heldKey={held?.key || ""}
                      canDrag={false}
                      paused={!!preview}
                      onSelect={selectPerson}
                      onPlace={(h, slot) => {
                        peopleOpen = false;
                        placeOn(slot, h);
                      }}
                    />
                  </div>
                </div>
              {/if}
            </div>
          {/if}
          {#if toast}
            <Banner
              tone={toast.tone}
              message={toast.message}
              onRetry={toast.undo || null}
              retryLabel="Undo"
              onDismiss={() => (toast = null)}
              class="shadow-pop"
            />
          {/if}
        </div>
      {/snippet}
      {#if inAssign && !xl}{@render assignBar()}{/if}

      <div class="grid items-start gap-5 {railEmpty && !inAssign ? '' : 'xl:grid-cols-[minmax(0,1fr)_20rem]'}">
        {#if inAssign}
          {#if xl}
            <aside
              class="sticky order-2 flex flex-col"
              style={`top: ${headTop + 8}px; max-height: calc(100vh - ${headTop + 16}px)`}
              aria-label="People who answered"
            >
              <SchedulePeopleRail
                people={board.people}
                notAnswered={board.notAnswered}
                {roster}
                heldKey={held?.key || ""}
                canDrag={true}
                {touch}
                paused={!!preview}
                onSelect={selectPerson}
                onDragStart={startDrag}
                onPlace={(h, slot) => placeOn(slot, h)}
              />
            </aside>
          {/if}
        {:else if railEmpty}
          <p class="flex items-center gap-2 text-sm text-ink/75" role="status">
            <CircleCheck class="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
            Every class has an instructor and nothing needs checking.
          </p>
        {:else}
          <aside class="xl:order-2" aria-label="Needs attention">
            <!-- Phones: one summary row, so the timetable stays near the top. -->
            <div class="rounded-card border border-ink/8 bg-white shadow-card lg:hidden">
              <button
                type="button"
                class="flex min-h-12 w-full items-center justify-between gap-3 px-4 py-2.5 text-left"
                aria-expanded={railOpen}
                aria-controls="attention-phone"
                onclick={() => (railOpen = !railOpen)}
              >
                <span class="min-w-0">
                  <span class="block text-sm font-bold text-ink">Needs attention</span>
                  <span class="block text-[13px] tabular-nums text-ink/70">{openSlots.length} open · {checks.length} to check</span>
                </span>
                <span class="inline-flex shrink-0 items-center gap-1 text-[13px] font-semibold text-accent-strong">
                  {railOpen ? "Hide" : "Show"}
                  <ChevronDown class="h-4 w-4 transition-transform {railOpen ? 'rotate-180' : ''}" aria-hidden="true" />
                </span>
              </button>
              {#if railOpen}
                <div id="attention-phone">
                  <ScheduleAttentionRail
                    bare
                    {openSlots}
                    {checks}
                    {roster}
                    {recsFor}
                    {readOnly}
                    busyId={assigningId}
                    onAssign={assign}
                    onOpen={openSlot}
                  />
                </div>
              {/if}
            </div>
            <div class="hidden lg:block">
              <ScheduleAttentionRail
                {openSlots}
                {checks}
                {roster}
                {recsFor}
                {readOnly}
                busyId={assigningId}
                onAssign={assign}
                onOpen={openSlot}
              />
            </div>
          </aside>
        {/if}

        <div class="min-w-0 space-y-4 xl:order-1">
          {#if inAssign && xl}{@render assignBar()}{/if}
          <!-- svelte-ignore a11y_no_static_element_interactions -->
          <div class="hidden space-y-5 lg:block" onfocusin={trackFocus}>
            {#each rooms as room (room)}
              <ScheduleRoomTable
                {room}
                {plan}
                slots={active}
                {roster}
                {warningsFor}
                showChanges={showChanges && !inAssign}
                findKey={inAssign ? "" : findKey}
                readOnly={readOnly || !!held || !!preview}
                keepSpace={!readOnly}
                extrasFor={cellExtras}
                onPick={cellPick}
                onOpen={openSlot}
                onAdd={addSlot}
              />
            {/each}
          </div>
          <div class="lg:hidden">
            <ScheduleDayList
              slots={active}
              {rooms}
              {roster}
              {warningsFor}
              showChanges={showChanges && !inAssign}
              findKey={inAssign ? "" : findKey}
              readOnly={readOnly || !!held || !!preview}
              keepSpace={!readOnly}
              extrasFor={cellExtras}
              onPick={cellPick}
              markDays={heldDays}
              bind:day={phoneDay}
              onOpen={openSlot}
              onAdd={addSlot}
            />
          </div>
        </div>
      </div>
    {/if}
  {/if}
</div>

<ScheduleSlotDrawer
  {supabase}
  target={drawerTarget}
  {plan}
  planSlots={active}
  {roster}
  {typeStats}
  {bookings}
  {readOnly}
  index={answerCount ? index : null}
  onClose={() => (drawerTarget = null)}
  onSaved={handleSaved}
  onDeleted={handleDeleted}
  onReopen={() => setStatus("draft")}
/>

<SlideOver
  open={refillOpen}
  title={refill?.source === "copy" && previousPlan ? `Start over from ${monthLabel(previousPlan.month)}` : "Replace from an upload"}
  eyebrow={plan ? `Draft plan · ${monthLabel(plan.month)}` : ""}
  width="min(100vw, 46rem)"
  closeLabel="Close"
  onClose={() => (refillOpen = false)}
  onClosed={() => (refill = null)}
>
  {#if refill && plan}
    {#key refill.key}
      <div class="px-5 py-5">
        <ScheduleStartPanel
          {supabase}
          mode="refill"
          {plans}
          {rosterRows}
          {plan}
          slotCount={active.length}
          {answerCount}
          initialSource={refill.source}
          onDone={handleStarted}
          onCancel={() => (refillOpen = false)}
        />
      </div>
    {/key}
  {/if}
</SlideOver>

<ConfirmDialog
  open={confirmingFinal}
  title={plan ? `Mark ${monthLabel(plan.month)} final?` : "Mark this plan final?"}
  message={finalMessage}
  confirmLabel="Mark final"
  tone="primary"
  busy={statusBusy}
  onConfirm={markFinal}
  onCancel={() => (confirmingFinal = false)}
/>

<ConfirmDialog
  open={confirmingDelete}
  title={plan ? `Delete the ${monthLabel(plan.month)} plan?` : "Delete this plan?"}
  message={plan
    ? `Its ${plural(active.length, "class", "classes")} go with it, including every instructor assigned here.${reqForm ? ` Its request form goes too${answerCount ? `, with ${plural(answerCount, "answer")}` : ""}.` : ""}${previousPlan ? ` ${monthLabel(previousPlan.month)} runs on in its place until the next plan.` : ""} This cannot be undone.`
    : ""}
  confirmLabel="Delete plan"
  tone="danger"
  busy={deletingPlan}
  onConfirm={removePlan}
  onCancel={() => (confirmingDelete = false)}
/>

<RequestFormDrawer
  {supabase}
  open={formDrawerOpen}
  {plan}
  slots={active}
  {roster}
  form={reqForm}
  slotIds={reqSlotIds}
  {index}
  answers={answerCount}
  notAnswered={board.notAnswered.length}
  {today}
  onClose={() => (formDrawerOpen = false)}
  onSaved={handleFormSaved}
/>

<AdjustPlanDrawer
  {supabase}
  open={adjustOpen && !readOnly && !!reqForm}
  {plan}
  slots={active}
  {roster}
  form={reqForm}
  slotIds={reqSlotIds}
  index={answerCount ? index : null}
  {today}
  onClose={() => (adjustOpen = false)}
  onClosed={adjustClosed}
  onChanged={refreshAfterAdjust}
  onEdit={openSlot}
  onChooseOffer={chooseOfferFromAdjust}
/>

<ScheduleDraftOptions
  open={draftsOpen}
  {plan}
  drafts={draftList}
  total={active.length}
  answers={answerCount}
  {applyingId}
  onPreview={previewDraft}
  onApply={applyDraft}
  onClose={() => (draftsOpen = false)}
/>

<ConfirmDialog
  open={!!pending && pending.decision.kind === "replace"}
  title={pending ? `Replace ${pending.decision.from}?` : ""}
  message={pending
    ? `${pending.held.name} takes ${slotLabel(pending.slot)} (${pendingFormat}) and ${pending.decision.from} comes off it. You can undo this.`
    : ""}
  confirmLabel={pending ? `Give it to ${firstName(pending.held.name)}` : "Replace"}
  tone="primary"
  busy={pendingBusy}
  onConfirm={() => resolvePending("only")}
  onCancel={cancelPending}
/>

<ScheduleChoiceDialog
  open={!!pending && pending.decision.kind === "unchecked"}
  title={pending ? (pending.held.person ? `${firstName(pending.held.name)} is not checked off for ${pendingFormat}` : `${firstName(pending.held.name)} is not on the roster`) : ""}
  message={pendingMessage}
  choices={pendingChoices}
  busy={pendingBusy}
  onChoose={resolvePending}
  onCancel={cancelPending}
/>

{#if dragPos && held}
  <div
    class="pointer-events-none fixed left-0 top-0 z-[80] max-w-[16rem] rounded-control border border-ink/15 bg-ink px-3 py-2 text-white shadow-pop"
    style={`transform: translate(${dragPos.x + 14}px, ${dragPos.y + 12}px)`}
    aria-hidden="true"
    data-drag-label
  >
    <p class="truncate text-sm font-semibold">{held.name}</p>
    {#if overInfo}
      <p class="truncate text-[12px] {overInfo.blocked ? 'text-red-200' : 'text-white/80'}">{overInfo.reason}</p>
    {:else}
      <p class="text-[12px] text-white/80">Drop on a class</p>
    {/if}
  </div>
{/if}

<style>
  /* The site layout puts overflow-x: hidden on both html and body, which
     makes body a scroll container that never scrolls, so position: sticky
     never sticks. On this tab clip instead (same look, no scroll container)
     so the day headers, the assign bar and the People rail stay in view. */
  :global(html:has([data-assign-bar]) body),
  :global(html:has([data-sticky-days]) body) {
    overflow-x: clip;
  }
  :global(html.lsp-dragging),
  :global(html.lsp-dragging *) {
    cursor: grabbing !important;
    user-select: none !important;
    -webkit-user-select: none !important;
  }
</style>
