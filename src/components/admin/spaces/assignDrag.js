// Pointer drag for "Assign from requests" (Schedule tab). Mouse, pen and
// touch through Pointer Events; no HTML5 drag and drop (it does not work on
// touch) and no requestAnimationFrame (hidden tabs starve it): every step
// runs straight from the pointer events, and edge scrolling runs on a timer.
//
// Drop targets are elements with data-drop-slot="<slot id>".

import { edgeScrollStep } from "./assignUi.js";

const SCROLL_TICK_MS = 16;

function targetAt(x, y) {
  if (typeof document === "undefined") return null;
  const el = document.elementFromPoint(x, y);
  const hit = el && el.closest ? el.closest("[data-drop-slot]") : null;
  return hit ? hit.getAttribute("data-drop-slot") : null;
}

/**
 * Starts tracking a possible drag from a pointerdown. Nothing happens until
 * the pointer moves `threshold` pixels, so a plain click stays a click.
 * Callbacks:
 *   onStart({ x, y })            the drag began
 *   onMove({ x, y }, slotId)     pointer moved or the page scrolled under it
 *   onDrop({ x, y }, slotId)     released (slotId null when not over a slot)
 *   onCancel()                   Escape, pointercancel, or released before
 *                                the drag began (then onCancel is not called
 *                                and nothing happens)
 * Returns { dragging(): boolean, stop() }.
 * @param {PointerEvent} event
 * @param {{ threshold?: number, topInset?: () => number, onStart?: Function, onMove?: Function, onDrop?: Function, onCancel?: Function }} handlers
 */
export function trackDrag(event, { threshold = 6, topInset = () => 0, onStart, onMove, onDrop, onCancel } = {}) {
  const pointerId = event.pointerId;
  const start = { x: event.clientX, y: event.clientY };
  let pos = { ...start };
  let started = false;
  let timer = null;
  let done = false;

  function stop() {
    if (done) return;
    done = true;
    clearInterval(timer);
    window.removeEventListener("pointermove", move, true);
    window.removeEventListener("pointerup", up, true);
    window.removeEventListener("pointercancel", cancel, true);
    window.removeEventListener("keydown", key, true);
    document.documentElement.classList.remove("lsp-dragging");
  }

  function begin() {
    started = true;
    document.documentElement.classList.add("lsp-dragging");
    onStart?.(pos);
    onMove?.(pos, targetAt(pos.x, pos.y));
    timer = setInterval(() => {
      const step = edgeScrollStep(pos.y, window.innerHeight, { top: topInset() });
      if (!step) return;
      const before = window.scrollY;
      window.scrollBy(0, step);
      if (window.scrollY !== before) onMove?.(pos, targetAt(pos.x, pos.y));
    }, SCROLL_TICK_MS);
  }

  function move(e) {
    if (e.pointerId !== pointerId) return;
    pos = { x: e.clientX, y: e.clientY };
    if (!started) {
      if (Math.hypot(pos.x - start.x, pos.y - start.y) < threshold) return;
      begin();
      return;
    }
    e.preventDefault();
    onMove?.(pos, targetAt(pos.x, pos.y));
  }

  function up(e) {
    if (e.pointerId !== pointerId) return;
    const wasStarted = started;
    stop();
    if (wasStarted) {
      pos = { x: e.clientX, y: e.clientY };
      onDrop?.(pos, targetAt(pos.x, pos.y));
    }
  }

  function cancel(e) {
    if (e.pointerId !== pointerId) return;
    const wasStarted = started;
    stop();
    if (wasStarted) onCancel?.();
  }

  function key(e) {
    if (e.key !== "Escape" || !started) return;
    e.preventDefault();
    e.stopPropagation();
    stop();
    onCancel?.();
  }

  window.addEventListener("pointermove", move, true);
  window.addEventListener("pointerup", up, true);
  window.addEventListener("pointercancel", cancel, true);
  window.addEventListener("keydown", key, true);

  return { dragging: () => started, stop };
}
