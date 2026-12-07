<!--
  Schedule tab: one line under the plan summary that says where the
  month's request form stands and offers the next step:
    no form              ask instructors (opens the request form drawer)
    form, no answers     copy the link
    form with answers    assign from requests
  While the plan is a draft and has a form, "Adjust plan" opens the drawer
  that adds times to the plan and the form in one go.
  Before the class requests update is in the database it shows the calm
  "not switched on yet" note instead.
-->
<script>
  import { CalendarPlus, Check, Copy, Inbox, Send } from "@lucide/svelte";
  import Button from "../ui/Button.svelte";
  import { monthOnly } from "./scheduleUi.js";
  import { formState, formStatusLine } from "./assignUi.js";

  let {
    phase = "idle", // idle | loading | off | error | ready
    error = "",
    form = null,
    offered = 0,
    answers = 0,
    notAnswered = 0,
    today = "",
    month = "",
    readOnly = false,
    copied = false,
    onOpenForm = () => {},
    onCopyLink = () => {},
    onAssign = () => {},
    onShowAnswers = () => {},
    onAdjust = () => {},
    onRetry = () => {},
  } = $props();

  const formNow = $derived(formState(form, today));
  const line = $derived(formStatusLine({ form, month, answers, notAnswered, today, offered }));
</script>

{#if phase === "off"}
  {#if !readOnly}
    <p class="text-[13px] text-ink/70" data-request-strip="off">Class requests are not set up on this site yet. Ask whoever looks after the website to turn them on.</p>
  {/if}
{:else if phase === "error"}
  <p class="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-ink/75" data-request-strip="error">
    {error || "Could not load the request form."}
    <button type="button" class="rounded font-semibold text-accent-strong underline-offset-2 hover:underline" onclick={onRetry}>Try again</button>
  </p>
{:else if phase === "ready"}
  {#if !form}
    {#if !readOnly}
      <section class="flex flex-col gap-3 rounded-card border border-ink/8 bg-white px-4 py-3 shadow-card sm:flex-row sm:items-center sm:justify-between" aria-label="Request form" data-request-strip="none">
        <div class="min-w-0">
          <p class="text-sm font-semibold text-ink">Ask instructors which {monthOnly(month)} classes they want.</p>
          <p class="mt-0.5 text-[13px] leading-5 text-ink/70">They pick and rank classes from one link. You assign from their answers here.</p>
        </div>
        <Button variant="dark" icon={Send} class="shrink-0" onclick={onOpenForm}>Request form</Button>
      </section>
    {/if}
  {:else}
    <!-- The buttons sit beside the line when there is room for both and
         wrap under it when there is not (a narrow window, a long line). -->
    <section class="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 rounded-card border border-ink/8 bg-white px-4 py-3 shadow-card" aria-label="Request form" data-request-strip={answers ? "answers" : "form"}>
      <div class="min-w-0 flex-[1_1_22rem]">
        <p class="text-sm tabular-nums text-ink">
          <span class="font-semibold">Request form:</span>
          {line}
        </p>
        {#if offered === 0 && !readOnly}
          <p class="mt-0.5 text-[13px] leading-5 text-amber-900">The form offers no classes right now, so instructors see that nothing is open. Choose which classes to offer.</p>
        {:else if readOnly && answers}
          <p class="mt-0.5 text-[13px] leading-5 text-ink/70">This plan is final. Reopen it to assign from the answers.</p>
        {:else if !answers && formNow === "open"}
          <p class="mt-0.5 text-[13px] leading-5 text-ink/70">Send the link to the team chat. Answers show up here as they come in.</p>
        {/if}
      </div>
      <!-- Phones: tighter buttons without icons that grow to share each
           row, so four of them take two rows, not three. -->
      <div class="flex shrink-0 flex-wrap items-center gap-2 max-sm:w-full max-sm:[&_button]:min-h-11 max-sm:[&_button]:grow max-sm:[&_button]:px-3 max-sm:[&_button_svg]:hidden">
        {#snippet adjust()}
          <span class="contents" data-adjust-plan><Button variant="secondary" icon={CalendarPlus} onclick={onAdjust}>Adjust plan</Button></span>
        {/snippet}
        {#if offered === 0 && !readOnly}
          <Button variant="dark" onclick={onOpenForm}>Choose classes</Button>
          {@render adjust()}
        {:else if answers && !readOnly}
          <Button variant="dark" onclick={onAssign}>Assign from requests</Button>
          <Button variant="secondary" icon={Inbox} onclick={onShowAnswers}>See answers</Button>
          {@render adjust()}
          <Button variant="ghost" onclick={onOpenForm}>Request form</Button>
        {:else if readOnly}
          {#if answers}<Button variant="secondary" icon={Inbox} onclick={onShowAnswers}>See answers</Button>{/if}
        {:else}
          {#if formNow === "open"}
            <Button variant="dark" icon={copied ? Check : Copy} onclick={onCopyLink}>{copied ? "Link copied" : "Copy link"}</Button>
          {/if}
          {@render adjust()}
          <Button variant="secondary" onclick={onOpenForm}>Request form</Button>
        {/if}
      </div>
    </section>
  {/if}
{/if}
