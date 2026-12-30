<!--
  Private Events · the exact email, before it goes out. The edge function
  builds it from the database; this screen shows what came back and can only
  say "send that". The preview runs in a sandboxed frame with no scripts.
-->
<script>
  import { untrack } from "svelte";
  // The same file the mailer attaches, as a data address: the sandboxed frame
  // has no origin to load from.
  import logo from "../../../../marketing/private-event-emails/logo-184.png?inline";
  import SlideOver from "../marketing/SlideOver.svelte";
  import Banner from "../ui/Banner.svelte";
  import Button from "../ui/Button.svelte";
  import Skeleton from "../ui/Skeleton.svelte";
  import { looksLikePhone, namesPrivateClient, notFilledIn, tellProblem } from "../../../lib/dashboard/privateEventFlow.js";
  import { callNotifier } from "../../../lib/dashboard/privateEventsData.js";

  let {
    supabase,
    target = null, // { event, person }
    onClose = () => {},
    onSent = () => {}, // (person)
    onChanged = () => {}, // something may have been recorded: reload
    onOpenPerson = () => {},
    onEdit = () => {}, // (event id)
    onTold = () => {}, // (event, person): told by text or call instead
  } = $props();

  let preview = $state.raw(null);
  let loading = $state(false);
  let sending = $state(false);
  let error = $state.raw(null); // { message, code }

  let seq = 0;
  async function load(keepError = false) {
    const mine = ++seq;
    loading = true;
    if (!keepError) error = null;
    preview = null;
    const res = await callNotifier(supabase, "preview", { eventId: target.event.id, instructorId: target.person.instructor_id });
    if (mine !== seq) return;
    loading = false;
    if (res.error) error = { message: res.error, code: res.code };
    else preview = res.data;
  }
  $effect(() => {
    const t = target;
    untrack(() => {
      if (t) load();
    });
  });

  const state_ = $derived(preview?.state || null);
  const to = $derived(state_?.to || "");
  const kind = $derived(state_?.kind || "");
  const html = $derived(preview ? preview.email.html.replaceAll("cid:lsplogo", logo) : "");
  const phoneIn = $derived(kind && kind !== "cancel" && looksLikePhone(`${state_.details.note || ""} ${state_.details.bring || ""}`));
  const needs = $derived(state_?.needs || []);
  const blanks = $derived(kind === "assign" || kind === "update" ? notFilledIn(state_.details) : []);
  const named = $derived(kind && kind !== "cancel" && namesPrivateClient(state_.details, target?.event?.request));
  // Told by staff already: this email only goes out as well.
  const also = $derived(state_?.reason === "told_by_hand");
  const canTell = $derived(preview && !state_.open_notice && !also && !tellProblem(target?.event || {}, kind));
  const off = $derived(kind === "cancel" && state_?.cause !== "event_cancelled"); // the event still goes ahead
  const sendLabel = $derived(kind === "update" ? "Send the changes" : kind === "cancel" && !off ? "Send the cancellation" : "Send this email");
  const blocked = $derived(
    !preview ? ""
      : needs.includes("address") && needs.includes("format") ? "This event is off site with no address, and it has no format. Add both before you email anyone."
      : needs.includes("address") ? "This event is off site and has no address yet. Add it before you email anyone."
      : needs.includes("format") ? "This event has no format yet. Pick one before you email anyone."
      : !preview.configured ? "The email sender is not set up yet, so nothing can be sent from here. Tell them yourself, then press I told them myself."
      : !to ? `There is no email on file for ${state_.name}. Tell them yourself, or add one.`
      : state_.contact_leak ? "The client's phone number or email is in something the instructor would see. Take it out of the event first."
      : state_.open_notice ? "The last email to them is still unclear. Settle that first."
      : "",
  );

  async function send() {
    if (sending || !preview || blocked) return;
    sending = true;
    error = null;
    const { event, person } = target;
    const res = await callNotifier(supabase, "send", { eventId: event.id, instructorId: person.instructor_id, seen: preview.state });
    sending = false;
    if (!res.error) return onSent(person);
    error = { message: res.error, code: res.code };
    onChanged();
    // Show the new version to look at. After an unclear send, show nothing to press.
    if (res.code === "changed") load(true);
    else if (res.code === "unclear") preview = null;
  }
</script>

<SlideOver open={!!target} title={kind === "update" ? "Send the changes" : off ? "Tell them they are off it" : kind === "cancel" ? "Send the cancellation" : also ? "Email the details too" : "Notify instructor"} width="min(100vw, 46rem)" closeDisabled={sending} {onClose}>
  <div class="flex min-h-full flex-col">
  <div class="flex-1 space-y-4 p-4 md:p-5">
    {#if error}<Banner tone={error.code === "unclear" || error.code === "changed" ? "warning" : "error"} message={error.message} />{/if}
    {#if loading}
      <div class="space-y-3" aria-busy="true" aria-label="Loading the email"><Skeleton variant="text" class="h-5 w-64" /><Skeleton variant="text" class="h-80 w-full" /></div>
    {:else if preview}
      {#if blocked}
        <Banner tone="warning">
          {blocked}
          {#if needs.length}<button type="button" class="ml-1 font-semibold underline underline-offset-2" onclick={() => onEdit(target.event.id)}>Edit the event</button>
          {:else if !to && preview.configured}<button type="button" class="ml-1 font-semibold underline underline-offset-2" onclick={() => onOpenPerson(target.person.instructor_id)}>Open their profile</button>{/if}
        </Banner>
      {/if}
      {#if named}<Banner tone="warning">The client's full name is in what the instructor will see. Use a shorter event name if they are a private person. <button type="button" class="ml-1 font-semibold underline underline-offset-2" onclick={() => onEdit(target.event.id)}>Edit the event</button></Banner>{/if}
      {#if blanks.length && !needs.length}
        <p class="text-[14px] leading-6 text-ink/80">Not filled in yet: {blanks.join(", ")}. <button type="button" class="font-semibold text-accent-strong underline-offset-2 hover:underline" onclick={() => onEdit(target.event.id)}>Add them</button>, or send as is.</p>
      {/if}
      {#if phoneIn}<Banner tone="warning" message="There is something like a phone number in the note or the bring list. The instructor will see it. Questions are meant to go to collab@latinasweatproject.com." />{/if}
      <dl class="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-3 gap-y-1 text-[14px] leading-6">
        <dt class="text-ink/65">To</dt>
        <dd class="break-words text-ink">{state_.name}{to ? `, ${to}` : ""}</dd>
        <dt class="text-ink/65">Replies to</dt>
        <dd class="break-words text-ink">collab@latinasweatproject.com</dd>
        <dt class="text-ink/65">Subject</dt>
        <dd class="break-words font-semibold text-ink">{preview.email.subject}</dd>
      </dl>
      <iframe title="The email" srcdoc={html} sandbox="" class="h-[60vh] min-h-[22rem] w-full rounded-control border border-ink/12 bg-white"></iframe>
    {:else if error?.code === "not_set_up" || error?.code === "failed"}
      <p class="text-[14px] leading-6 text-ink/80">Tell {target?.person.name} by text or call, then press the button so the event shows it.</p>
      <Button class="min-h-11 md:min-h-10" onclick={() => onTold(target.event, target.person)}>I told them myself</Button>
    {/if}
  </div>
  {#if preview && !loading}
    <!-- Always in sight: the email scrolls behind it. On a phone, send is first. -->
    <div class="sticky bottom-0 z-10 grid grid-cols-2 gap-2 border-t border-ink/12 bg-white px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 md:flex md:items-center md:justify-end md:gap-3 md:px-5">
      <Button variant="ghost" class="min-h-11 md:min-h-10 {canTell ? '' : 'max-md:col-span-2'}" disabled={sending} onclick={onClose}>Not now</Button>
      {#if canTell}<Button class="min-h-11 md:min-h-10" disabled={sending} onclick={() => onTold(target.event, target.person)}>I told them myself</Button>{/if}
      <Button variant="primary" class="min-h-11 max-md:order-first max-md:col-span-2 md:min-h-10" loading={sending} disabled={!!blocked} onclick={send}>{sendLabel}</Button>
    </div>
  {/if}
  </div>
</SlideOver>
