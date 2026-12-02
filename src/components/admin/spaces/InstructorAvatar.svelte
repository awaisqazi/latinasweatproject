<!--
  An instructor's round avatar: the site's popup photo when one exists for
  the slug of their exact full name, else their initials on a quiet fill.
  The photo set is read at build time (file names only), so a missing photo
  never asks the server for a file that is not there.
-->
<script module>
  import { instructorInitials, instructorSlug } from "../../../data/popUpShared.js";

  const PHOTO_SLUGS = new Set(
    Object.keys(import.meta.glob("/public/images/popup/instructors/*-160.webp")).map((path) =>
      path.slice(path.lastIndexOf("/") + 1).replace(/-160\.webp$/, ""),
    ),
  );

  /** The photo URL for a full name, or null. */
  export function instructorPhoto(name) {
    const slug = instructorSlug(String(name || ""));
    return slug && PHOTO_SLUGS.has(slug) ? `/images/popup/instructors/${slug}-160.webp` : null;
  }
</script>

<script>
  let { name = "", size = 40, class: className = "" } = $props();

  const photo = $derived(instructorPhoto(name));
  const initials = $derived(instructorInitials(String(name || "").trim() || "?"));
</script>

{#if photo}
  <img
    src={photo}
    alt=""
    width={size}
    height={size}
    loading="lazy"
    decoding="async"
    class="shrink-0 rounded-full bg-brand-soft object-cover {className}"
    style={`width:${size}px;height:${size}px`}
  />
{:else}
  <span
    class="grid shrink-0 place-items-center rounded-full bg-ink/[0.06] font-semibold text-ink/70 {className}"
    style={`width:${size}px;height:${size}px;font-size:${Math.round(size * 0.36)}px`}
    aria-hidden="true">{initials}</span
  >
{/if}
