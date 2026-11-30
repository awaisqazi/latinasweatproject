# The Latina Sweat Project — Comprehensive Design Language & Repository Handbook

Welcome to the comprehensive design and architectural handbook for **The Latina Sweat Project** (LSP). This document serves as the absolute single source of truth for the styling patterns, user experience standards, client-side interactions, and repository conventions across the entire digital presence of LSP. 

Use this handbook to maintain visual consistency, optimize mobile-first conversions, and ensure accessibility for every upcoming feature, page, and portal.

---

## 🎨 1. Core Visual Identity & Color System

LSP utilizes a warm, organic, yet highly vibrant color system that celebrates culture, wellness, and movement. The color system is designed to look premium and highly polished, using specific curated tones instead of standard browser colors.

### The Core Color Palette
| Color Token | Hex / Class | Ideal Use Case | Visual Tone |
| :--- | :--- | :--- | :--- |
| **Off-Black** | `#1e1e1e` / `bg-off-black` | Dominant text color, dark mode sections, primary buttons | Modern, grounding, premium |
| **Vibrant Pink** | `#b5a18d` / `text-vibrant-pink` | Primary brand accent, brand headers, active focus states, buttons | Warm, elegant, high-energy |
| **Accent Gold** | `#ffbd59` / `text-accent-gold` | Secondary accent, highlight text, run/miles club badges, warning borders | Energetic, sunny, inviting |
| **Kids Clay** | `#c7602d` | Youth and family event headings, badges, and CTAs | Playful, warm, legible over sand backgrounds |
| **Teal** | `text-teal-600` / `bg-teal-600` | Health & wellness collaborations, community safety events | Grounded, calm, medical-community trust |
| **Sky** | `text-sky-500` / `bg-sky-400` | Giving campaigns, donation cards, spring events | Fresh, airy, hopeful |
| **Natural Sand** | `#f5ede3` to `#e8d8c2` | Light section gradients, soft block backgrounds | Grounding, earthy, organic |

### Typography Guidelines
- **Primary Brand Headings**: Font family **Rubik** (or modern high-weight sans-serif like Outfit) with font weight `font-extrabold` or `font-bold` for large titles to create an impactful visual hierarchy.
- **Body Text**: Font family **Inter** or standard premium sans-serif `font-body` with `text-medium-gray` (`text-gray-500` or `text-white/70` in dark sections) to maintain superior readability.

---

## 🔄 2. The Alternating Section Background Pattern (`index.astro` & Shared Layouts)

To create a dynamic visual rhythm and keep users engaged, pages like `src/pages/index.astro` employ an alternating light-and-dark section design pattern. 

```mermaid
graph TD
    Hero["Opening hero, Mural Park (Dark green, OpeningHero)"] --> Sec1["Our new home (Light cream, NewHomeSection, photo RIGHT)"]
    Sec1 --> Sec2["LSP Giving Tuesday (Dark ink, GivingTuesdayHomeBand, mat floor LEFT; to Dec 3 2026)"]
    Sec2 --> Sec2b["Holiday Gift Drive (Light flyer cream, GiftDriveHomeBand, tree photo LEFT; to Dec 13 2026)"]
    Sec2b --> Sec3["LSP Posadas + Posada Craft Days (Light paper, PosadaHomeBand, save-the-date RIGHT; to Dec 19 2026)"]
    Sec3 --> Sec4["Annual Gala 2026 recap (bg-off-black, photo LEFT)"]
    Sec4 --> Sec5["Relive the summer recap band (Light)"]
    Sec5 --> Sec6["ABC7 Windy City Weekend (bg-off-black, player RIGHT)"]
    Sec6 --> Sec7["Events carousel (Light)"]
    Sec7 --> Sec8["40 Under 40 (bg-off-black)"]
    Sec8 --> Sec9["Día de los Muertos recap (Dark, papel picado seam)"]
    Sec9 --> Sec10["In The Press (Light)"]
    Sec10 --> Sec11["Instagram (bg-off-black)"]
```

> [!NOTE]
> **June 2026 reorder.** Pride in the Park (Jun 14) and Kids Day (Jun 14) were removed once they passed, and Father's Day at LSP (Jun 21) was added as the lead spotlight after the hero. Removing the two events (one light, one dark) left a count of 6 light vs 4 dark full-width sections after the dark hero, so the lower page was reordered to keep strict light/dark alternation and the media-side zig-zag intact: WGN9, 40 Under 40, Grand Opening, and Instagram (all dark) now interleave the light sections, and 40 Under 40's flyer was flipped to the right (`md:flex-row-reverse`) to keep the L/R/L/R/L/R spotlight rhythm. With a dark hero plus 6 light / 4 dark sections, one same-theme adjacency is mathematically unavoidable; it is parked at the very bottom (Events Carousel light -> In The Press light), the least prominent junction. Resolve it for free whenever the next dark section is added near the bottom.

> [!NOTE]
> **Juneteenth (Jun 19, 2026).** Honoring Juneteenth was added as the new lead light spotlight immediately after the hero, pushing the Noche Inolvidable Gala (dark) and Father's Day (light) each down one slot. The cadence stays strict from the top: Hero dark -> Juneteenth light -> Gala dark -> Father's Day light -> WGN9 dark, and on down. Counting the Gala countdown band (which predates this diagram and was previously undocumented), the page now runs **7 light / 5 dark** sections after the dark hero; the single unavoidable same-theme adjacency stays parked at the bottom (Events Carousel light -> Press light). The Juneteenth spotlight is weekend-timely: remove it and its links-page card once the holiday passes, then re-audit the cadence. Its right column is a "this weekend" text list, not a media graphic, so it sits outside the media-side zig-zag and does not affect it.

> [!NOTE]
> **Pride final-weekend refresh (Jun 27, 2026).** Once Juneteenth (Jun 19-21) and Father's Day (Jun 21) had passed, both were retired in one change and the two now-empty light slots were filled by Pride content, so the cadence and the media-side zig-zag were preserved with **zero reordering**: the lead Juneteenth slot became **Celebrating Pride** (lead light spotlight, copy left + a "this weekend in Chicago" text list right, outside the zig-zag), and the Father's Day slot became the **Pride Teacher Spotlight** (light, the two teacher cover cards on the **left** so it still zig-zags with the WGN9 video on the right below). Both keep their slot's light theme, so the strict sequence still reads Hero dark -> Pride light -> Gala dark -> Pride Teacher Spotlight light -> WGN9 dark, and the parked light/light adjacency stays at the bottom (Events Carousel -> Press). The Father's Day carousel card was swapped for a "Celebrate Pride with LSP" card (rainbow header, links to `/pride`). When Pride passes, retire both Pride sections + the carousel card and re-audit the cadence. Lesson: when a passed event leaves a light slot, refilling it with another **same-theme** section is far lower risk than reordering the page.

> [!NOTE]
> **July 2026: Pride retired, Sweat Fest added.** Pride Month ended June 30, so both homepage Pride sections (the lead spotlight and the Pride Teacher Spotlight) were retired, and the homepage events carousel's Pride card was replaced with a Sweat Fest card. Sweat Fest (tickets not yet on sale; see Option F below for the full identity) becomes the new lead light spotlight immediately after the hero, since it is the next chronologically upcoming event. The homepage was reordered and now runs **perfect strict alternation with zero same-theme adjacencies** (the long-parked Events Carousel -> Press light/light junction is resolved): Hero dark -> Sweat Fest light (lead) -> Gala dark -> Merch Drop light -> WGN9 dark -> Free Day Promo light -> 40 Under 40 dark -> Monday Miles light -> Grand Opening dark -> Events Carousel light -> Instagram dark -> Press light. (Correction to earlier notes: Monday Miles Community Runs is a LIGHT sand section, not dark; with 6 dark including the hero and 6 light, perfect alternation is achievable.) The mermaid diagram above reflects this order. Desktop media zig-zag after the reorder: Sweat Fest poster left -> Gala right -> Merch tee left -> WGN9 right -> 40 Under 40 left (flipped back from `md:flex-row-reverse` to `md:flex-row`) -> Monday Miles right -> Grand Opening left; Free Day, the Events carousel, and Instagram sit outside the zig-zag. The `/pride` page itself persists (not deleted); only its homepage/events/links/carousel placements were retired. The Header nav Pride items (`.pride-nav-text`, mobile "Celebrate Pride" card) are untouched by this change: they already self-hide via the date-gated `html.pride-2026` class in `PrideTheme.astro`.
>
> On the standalone events page (`src/pages/events.astro`), the **Celebrating Pride** featured section was deleted outright (it had no "next observance" successor the way Father's Day -> Pride did). To keep the rhythm intact after removing that light section, the **Sweat Fest** featured section was moved to lead the page (light, directly after the light page header, sanctioned by the Option C precedent below), and the Supabase-driven `<EventsList />` island (light) was moved from after Monday Miles to between the Gala (dark) and Monday Miles (dark) sections, so two adjacent dark sections don't collide. Final order: Page Header (light) -> Sweat Fest (light) -> Gala (dark) -> EventsList (light) -> Monday Miles (dark) -> Stay Connected (light).

> [!NOTE]
> **July 2026: Haus of LSP Summer Renaissance added (a 7th dark section).** Summer Renaissance (Sat Aug 1, 6-11 PM, Pilsen; see Option G below for the identity) is chronologically the soonest event, but its identity is a **dark** nightlife collage, and a dark section cannot sit against the dark hero. So Sweat Fest keeps the lead light slot and Summer Renaissance takes the **first dark slot**, directly after it. Adding a 7th dark section to a 6-dark/6-light page makes strict alternation impossible without a rotation, so every dark section below it was rotated **down one light-slot** (five adjacent pair swaps executed as a marker-based block reorder): Hero dark -> Sweat Fest light -> **Summer Renaissance dark** -> Merch Drop light -> Gala dark -> Free Day Promo light -> WGN9 dark -> Monday Miles light -> 40 Under 40 dark -> Events Carousel light -> Grand Opening dark -> Press light -> Instagram dark. Perfect alternation holds with zero same-theme adjacencies; the page now ends dark (Instagram) before the footer. Media zig-zag re-audit after the rotation: Sweat Fest poster left -> **Summer Renaissance collage right** -> Merch tee left -> Gala photo right -> **WGN9 video flipped to the left** (`lg:order-*` on its two grid children) -> Monday Miles right -> 40 Under 40 left -> **Grand Opening image flipped to the right** (swapped `lg:order-*`). Free Day, the Events carousel, and Instagram remain outside the zig-zag. The carousel gained a Summer Renaissance card in first position (soonest event). The mermaid diagram above reflects the new order.
>
> On the standalone events page, the dark Summer Renaissance featured section (`id="summer-renaissance"`, `scroll-mt-28`) was inserted **between the light page header and the light Sweat Fest section**, which both leads with the soonest event and dissolves that page's long-standing header -> Sweat Fest light/light adjacency: Page Header (light) -> Summer Renaissance (dark) -> Sweat Fest (light) -> Gala (dark) -> EventsList (light) -> Monday Miles (light sand, pre-existing) -> Stay Connected (light).

> [!NOTE]
> **August 2026: Summer Renaissance + Free Day retired, Graduation 2026 leads.** Summer Renaissance (passed Aug 1) and the free-class-days promo (campaign ended) were retired from every placement: homepage sections, carousel card, events featured section, links cards, and both highlight bubbles (the `/hausoflsp` page persists, per the Pride precedent). The **Graduation 2026** recap (Option H below) then took the LEAD slot directly after the hero at the user's direction, in its DARK candlelit-rose identity, which makes the hero -> graduation junction the page's one intentional same-theme adjacency: it is carried by the **"candlelit horizon" seam** (a static gold+orchid glow wash across the section's top edge plus breathing candle pools and rising bokeh dots, all on the slow `gala-ambient` breathe), and by the palette contrast between the hero's neutral black overlay and the section's warm rose-ink. Final homepage order: Hero D -> **Graduation D (crafted seam)** -> Sweat Fest L -> Gala D -> Merch L -> WGN9 D -> Monday Miles L -> 40 Under 40 D -> Events Carousel L -> Grand Opening D -> Press L -> Instagram D; every junction below the seam strictly alternates. Desktop media zig-zag: Graduation RIGHT -> Sweat Fest LEFT -> Gala RIGHT -> Merch LEFT -> WGN9 RIGHT -> Monday Miles LEFT -> 40 Under 40 RIGHT -> Grand Opening LEFT (carousel + Instagram outside). Note: the v4 Sweat Fest section's top strip is the checkerboard tile strip (the sunrise `h-1` gradient belonged to the pre-checkerboard identity). The events page runs Header L -> **Graduation recap D** (`id="graduation-2026"`) -> Sweat Fest L -> Gala D -> EventsList L -> Monday Miles L -> Stay Connected L. The events carousel leads with the "Graduation 2026 Gallery" card; links feature cards run Graduation -> Sweat Fest -> Gala (chronological: Aug 7 recap, Aug 22, Sep 25) with a "Grad 2026" bubble first in the highlights bar and the Free Classes bubble/promo removed.

> [!NOTE]
> **September 2026: the gala takes the lead.** Full-evening (Benefactor) tickets close **Tuesday, September 15 at 11:59 PM Chicago** and the gala itself is **Friday, September 25**, so for the closing stretch the Annual Gala was promoted out of the middle of the page into the homepage marquee slot directly under the hero. That makes the hero -> gala junction the page's one intentional same-theme adjacency (it replaces the retired Graduation "candlelit horizon" seam), and it is carried by a crafted **gold seam**: a `.gala-foil-rule` hairline on the very top edge, a full-width **static** gold wash pooling up into the hero (`radial-gradient` at `rgba(255,189,89,0.18)`, `h-40`, no animation), two slow-breathing `.gala-ambient` blobs (gold left, mauve right, staggered `animation-delay`), the `.gala-lattice` diamond weave at 5% over the whole section, and a sparse desktop-only field of 12 floating gold motes (`hidden lg:block`, motion-safe). Final homepage order: Hero D -> **Gala D (crafted gold seam)** -> "Relive the summer" recap band L -> WGN9 D -> Monday Miles Tee L -> 40 Under 40 D -> Monday Miles L -> Grand Opening D -> Events carousel L -> Instagram D -> Press L; every junction below the seam strictly alternates. Desktop media zig-zag: Gala photo LEFT -> WGN9 video RIGHT -> Tee LEFT -> 40 Under 40 flyer RIGHT -> Monday Miles visual LEFT -> **Grand Opening image flipped to the RIGHT** (its two `lg:order-*` values swapped: copy `lg:order-1`, image `lg:order-2`). The recap band, carousel, Instagram, and Press sit outside the zig-zag. The mermaid diagram above reflects this order. In the same pass the Studio / Grand Opening section was rewritten as **"A New Chapter"** for the studio relocation: daily classes at 949 W 16th St run through September 25, pop-up classes and community programming follow around the neighborhood, the new Pilsen home opens early 2027, and a second ghost CTA sends people to `/donate` alongside the existing schedule button; its slot (7), its dark `bg-off-black` theme, and its RIGHT media side are all unchanged. About's "Our Studio Is Open" and "Our New Home" sections became **"A New Chapter"** and **"Our Next Home"** (same relocation copy as the homepage: classes through Sep 25, pop-up after, new Pilsen home early 2027, donate CTA), and the 2025 Impact Wrapped "New Home" milestone was reworded to past tense as **"First Studio"**.
>
> **Retirements.** The **YTT '26 Trio community classes** (series ended Aug 31) came off every surface: the homepage companion band, the events-page trio strip, the `/schedule` section, and the links card. **Graduation 2026 and Sweat Fest '26 were demoted from full spotlights to a single light two-card "Relive the summer" recap band**, where each card is still an ambassador of its own identity per the Option H exception below: Graduation keeps the candlelit-rose room (Fraunces, `#f0c57c` gold, candle-bokeh dots, cream keepsake mat, never `.gala-foil` or `accent-gold`) and Sweat Fest keeps the v4 checkerboard print kit (honeydew field, `#123f36` ink, `sf-*` utilities, hard magenta offset shadow). The **Sweat Fest merch drop section and `<MerchLightbox />` were removed from the homepage** (that drop sold on site on Aug 22 only), along with the `.home-merch-*` styles and the now-unused imports. The light-band copy of `GalaTicketDeadline` also came off the homepage: the gala spotlight carries the inline module instead, so the page makes one ask.
>
> **Carousel and hero pill.** The events carousel heading became **"Events at LSP"** (it holds recaps now, not only upcoming events) and its four cards run **Gala -> Monday Miles -> Graduation 2026 Gallery -> Sweat Fest**. The gala card's three top badges became two: "Black tie" and a gold `data-gala-days-left` chip prefixed by a small rotated gold diamond. The hero pill keeps the gala announcement, swaps its `animate-ping` dot for a static `h-1.5 w-1.5 rotate-45 bg-accent-gold` diamond, and ends in a live `data-gala-closes-in` span, so it reads "Annual Gala · Sep 25 · closes in 4 days" and relabels itself as the phase changes (see the `GalaTicketDeadline` contract in 8B).

> [!NOTE]
> **September 2026: the same refresh on `/events`, `/schedule`, and `/links`.** **Events page** order: Page header L -> **Annual Gala D leading the page** (`id="noche-inolvidable-gala"` kept, with the eyebrow, foil H2, a `galaEvening` chip row, and an inline `GalaTicketDeadline`) -> Sweat Fest recap L -> Graduation 2026 recap D **with its YTT Trio strip deleted** (the trio slugs stay in `featuredSlugs` so the Supabase island never resurfaces them) -> `<EventsList />` -> Monday Miles -> Stay Connected. The old `events_top` deadline band was removed: the gala section leads now, so a second block would be spam. **Schedule page**: the redesigned `GalaTicketDeadline` banner (`context="schedule"`) sits at the very top above the policy strip, and the entire `#ytt-trio` section, its `.trio-*` styles, the `trio-pulse-gold` keyframes, and its script were deleted. **Links page**: the standalone bilingual deadline block above the highlights bar was removed; the highlights bar now runs **Gala 2026 -> Reader -> Grad 2026 -> Sweat Fest -> WGN -> YTT 2025 -> Therapy -> App** and the feature cards run **Gala -> Reader -> Graduation -> Sweat Fest**; the `#trio-card` is gone with its `.trio-next-tag` / `.trio-row` styles, its script block, and the `ytt_trio_ticket_click` branch. The gala card carries an inline **bilingual** `GalaTicketDeadline` between the price tiles and the closing `statusLabel` line, and its old bottom "Get Your Full-Night Gala Ticket" CTA was deleted so the card makes one ask; the "On Sale Now / A la Venta" chip became a gold `data-gala-days-left` chip using the standard `.lang-en` / `.lang-es` pair. Card `animation-delay` values were re-staggered to DOM order (80, 100, 115, 130 ms).

> [!NOTE]
> **September 26, 2026: ABC7 "Windy City Weekend" feature (the "on air" identity).** ABC7 Chicago's Windy City Weekend had Junior Board President Yari Jurado and incoming Vice President Savannah Alvarez on set on gala day (Sep 25): the mission, the three pillars, the search for the next studio, then a short yoga lesson with the hosts. The ABC7 article (`abc7chicago.com/post/latina-sweat-project-joins-windy-city-weekend-…/19872532/`) embeds the **full 23:33 episode** (video 19871878), not a clip; our segment starts at **19:29** and ABC7's embed URL accepts no start-time parameter (tested `&t=`, `&start=`, `#t=`), so every surface shows a "starts at 19:29" hint. **Rules:** embed only through the official `https://abc7chicago.com/video/embed/?pid=19871878` URL, never hotlink or self-host ABC7's mp4/HLS, always link the article. **Single source of truth:** `src/data/abc7WindyCity.js` (every EN/ES string, URLs, guests, chips, CTA labels, the abc blue `#0058f0` / ink `#202030` tokens); the press entry in `src/data/press.ts` reads from it and carries `key: "abc7-windy-city"` + `logo` (entries with `key` can be filtered out of grids where they have their own hero). **Player:** `src/components/Abc7Segment.astro` is a click-to-load facade (LSP-owned gala photo dimmed under scanlines, the ABC7 bug tile, a play button, the hint) that injects the iframe only on play, supports several instances per page, `lang="both"` for the links toggle, and outside triggers via `data-abc7-trigger="<player id>"`; it also always renders a "Trouble playing? Watch on ABC7" fallback link. **Identity:** design.md Option A dark section with an abc-blue top accent line, an abc-blue glow behind the player and gold behind the copy, an "On air · ABC7 Chicago" chip with a motion-safe red pulsing dot next to the logo in a small white rounded tile (the logo's dark "abc" circle disappears on dark backgrounds otherwise), Rubik black headline with the pink-to-gold gradient span, abc-blue primary CTA and a white ghost CTA. **Placements:** (1) `/press`: a full-bleed on-air hero (`#abc7-windy-city`, player first on mobile, right on desktop) between the page hero and the Reader clipping, the ABC7 card filtered out of the grid; the Reader clipping is untouched. (2) Homepage: the ABC7 spotlight **replaced the WGN9 spotlight in slot 4** (same dark theme, copy `lg:col-span-5` left, player `lg:col-span-7` RIGHT, natural DOM order), so the light/dark cadence and the media zig-zag are unchanged; the WGN9 spotlight is retired from the homepage but keeps its press card and `/wgn9-around-town`. The spotlight uses `overflow-clip` (not `overflow-hidden`) so a scroll-to-player call cannot scroll the section's own box. The gala recap spotlight gained a gold "Watch Yari and Savannah on ABC7" link and A New Chapter a "Hear Yari and Savannah tell the story on ABC7." sentence, both anchoring to `#abc7-windy-city`; press-grid cards now show an outlet logo tile when the entry has `logo`. (3) `/links`: the `#abc7-card` feature card sits directly after `#gala-card` (ink shell, abc-blue-to-gold top strip, "On TV / En TV" chip, bilingual byline, headline, short blurb, the player with `lang="both"`, hint, full-width abc-blue "Read on ABC7 / Leer en ABC7" bar); the "📺 ABC7" bubble is second in the highlights bar (Gala 2026 -> ABC7 -> Reader -> Grad 2026 -> Sweat Fest -> WGN -> YTT 2025 -> Therapy -> App) and the feature cards were re-staggered to 80, 95, 110, 125, 140 ms. (4) `/gala` recap: a compact `#abc7` band after `#gracias` (gold eyebrow with the logo tile, `font-display` H2, short blurb, inline player, ghost "Read on ABC7"). Tracking: `press_abc7_click` (article/video links) and `press_abc7_play` (facade activation) with contexts `press_abc7_hero`, `home_abc7_spotlight`, `home_gala_spotlight`, `home_new_chapter`, `links_abc7_card`, `gala_recap_abc7`.

> [!NOTE]
> **Post-gala recap (Sep 26, 2026).** The Annual Gala happened Friday, September 25, 2026 at MCA Chicago, so every gala placement outside `/gala` flipped from "sell tickets" to "recap: thank you, photos, what the night raised", following the Sweat Fest recap precedent (commit 3eccf3c). **Data:** `galaTeaser.isPast = true`, `statusLabel` "That's a wrap", `lateNightStatusLabel` "Thank you for a night at the MCA", `recapPath` `/gala`, `recapLabel` "Relive the night", plus a new `galaRecapCard` (eyebrow, heading "Gracias, comunidad", date line, EN blurb + one ES line, CTA "See the photos", three aggregate stats: $25,182.50 raised on the night, 40 paddles raised, 422 photos). `galaTickets`, `galaEvening`, and `galaTicketDeadline` stay exported as historical data but nothing public renders prices; `GalaTicketDeadline` resolves to its `past` phase and hides itself (so the `/schedule` band disappears on its own). **Homepage:** the lead slot, its dark theme, the crafted gold seam, the lattice, the ambient blobs, and the mote field are all unchanged, so the documented cadence (Hero D -> Gala D seam -> recap band L -> ...) is untouched; only the content became the recap: the local recap photo LEFT in `GalaPhotoFrame` (badge "Sep 25 · MCA Chicago"), copy RIGHT (eyebrow, foil H2 "Gracias, comunidad", the blurb, a three-stat row with Playfair numerals and gold small-caps labels), ONE gold CTA "See the photos" -> `/gala#photos` (`gala_recap_click` / `home_gala_recap`) and a ghost "Support the new home" -> `/donate`. Removed: the evening timeline (desktop track + mobile chips), the inline `GalaTicketDeadline`, the impact strip, "One night that funds the movement", and every ticket CTA and `data-gala-*` hook. The hero pill now reads "Annual Gala 2026 · Gracias, comunidad · see the photos" -> `/gala#photos` with no live spans, and the carousel card shows "Recap" + "422 photos" badges with a "Relive the night" CTA to `/gala`. **Events:** the leading dark section keeps `id="noche-inolvidable-gala"` for old anchors and becomes the recap block (eyebrow "Recap · Annual Gala 2026", foil H2, date/venue, blurb, three stats, gold "Relive the night" CTA + a text link to the Flickr album); the chip row, deadline module, and sponsor tease are gone, and the Header L -> Gala D -> Sweat Fest L cadence holds. **Links:** see the `/links` note in section 3. **Header:** the plain "Gala" nav link (desktop and mobile) already carried no date or on-sale badge, so it simply stays and points to `/gala`. **`/lspgala`** (printed on 150 paddles and the program, must keep working): post-gala state: H1 "Gracias, comunidad." with "The Annual Gala was Friday, September 25 at the MCA.", Give stays first, a "Relive the night · Photos and results" button to `/gala`, the program PDF link stays, the run of show is retitled "The evening as it happened", and the silent-auction button, the `/gala/live` link, and the `HubLive` island (stale live total; usage commented out, component untouched) were dropped. **`/silentauction`** now redirects to `/gala#auction` (the auction closed on the night). **The `/gala` page is now the recap of record**, in this order: hero, thank-you, the numbers, the paddle-raise constellation, the silent auction, the honors, the photos in four chapters (cocktail hour, dinner and honors, gallery and open bar, the fashion show and the dance floor), gratitude, and give. Its data lives in `src/data/galaRecap2026.js` (thank-you copy, `galaResults`, auction packages, honors, voices, sponsors) and `src/data/galaGallery2026.js` (all 422 Flickr stems + `galaAlbumChapters`). **Rule: results render as aggregates only** (totals, gift counts, levels, packages claimed); never donor, bidder, or guest names, and never caption people in photos. Homepage, events, and links card photos are local webp files in `public/images/gala/2026/recap-home/` (album #69, dinner under the gold lanterns; 1200w landscape + an 800x1000 4:5 crop), not hotlinked. `/gala` stays in the sitemap; `/lspgala` and `/silentauction` stay excluded.

> [!NOTE]
> **November 19, 2026: LSP Giving Tuesday and LSP Posadas join the top of the homepage.** The diagram above is the current order (the running list lives at the top of `src/pages/index.astro`). Two campaign bands sit right after "Our new home" and before the gala recap, in date order: **LSP Giving Tuesday** (Dec 1, `src/components/GivingTuesdayHomeBand.astro`) then **LSP Posadas + Posada Craft Days** (Dec 19, `src/components/PosadaHomeBand.astro`). Each keeps its own campaign identity (see the Giving Tuesday and Posada Craft Days sections; since the evening of Nov 19 the Giving Tuesday band also shows the instructors' top five race under its floor once three people have raised money, see "Homepage and `/links` placements"), and together they restore the strict cadence instead of breaking it: Hero D (green) -> Our new home L (cream) -> **Giving Tuesday D (the campaign's ink close, #1e1e1e, with its yellow studio floor)** -> **Posadas L (warm white paper)** -> Gala D -> ... The media zig-zag holds too: Our new home photo RIGHT -> **mat floor LEFT** -> **save-the-date RIGHT** -> gala photo LEFT -> ABC7 player RIGHT. Nothing else on the page was moved, restyled or reordered. **When Giving Tuesday steps back (after Dec 3, or toggled off) the Posadas paper band sits under the cream "Our new home" (light/light, two warm whites).** That window (Dec 4 to 19) is the page's documented exception: the Posadas band then draws the save-the-date's own hand-ruled 3 px ink line along its top edge as the seam (`data-pc-seam`, set at build time and kept current in the browser). Both bands turn themselves off by date at build time and in the browser; the rules and toggles are in the Posada Craft Days and Giving Tuesday sections.

### Purpose & Rationale
1. **Visual Cadence**: Breaking up large pages into clear chapters prevents visual fatigue and facilitates scrolling.
2. **Contextual Themes**: The colors are matched to the content. High-energy activities (e.g. running club, active video) are grounded in **Dark** (`bg-off-black`), whereas education, donation, and health initiatives are presented in warm, inviting **Light** background systems.
3. **Optimized Readability**: Alternating layouts forces contrast resets, ensuring the eye is consistently re-focused on the next primary call to action (CTA).

### Standard Code Blueprint for Alternating Sections
When adding, removing, or reordering a section, recalculate the entire homepage sequence from the neighboring sections and restore the light/dark cadence before shipping. Identify whether the changed section belongs in a light or dark theme and use the established tailwind and decorative classes:

#### Option A: Dark Theme (Charcoal / Midnight)
```astro
<section class="relative overflow-hidden bg-off-black py-16 sm:py-20">
  <!-- Glowing Background Blurs to add depth -->
  <div class="absolute -top-32 -left-20 w-[400px] h-[400px] bg-vibrant-pink/15 rounded-full blur-[120px] pointer-events-none"></div>
  
  <div class="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-white">
    <!-- Section Content Here -->
  </div>
</section>
```

#### Option B: Warm Natural Theme (Light Sand)
```astro
<section class="relative overflow-hidden bg-gradient-to-br from-[#f5ede3] via-[#ece0cf] to-[#e8d8c2] py-16 sm:py-20">
  <!-- Soft Teal/Gold background blobs -->
  <div class="absolute -top-24 -right-24 w-[420px] h-[420px] bg-teal-300/25 rounded-full blur-[110px] pointer-events-none"></div>
  
  <div class="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-off-black">
    <!-- Section Content Here -->
  </div>
</section>
```

#### Option C: Youth / Family Event Theme
Use this for kid-focused community events that need to feel warm, legible, and playful without drifting into a one-note primary-color palette. The first implementation was **Kids Day at LSP / Día del Niño en LSP** (passed June 14, 2026, now removed from all placements); keep this pattern on hand for the next youth/family event.

On `src/pages/index.astro`, use the dark youth variant when the surrounding section rhythm needs a contrast reset:

```astro
<section class="relative overflow-hidden bg-off-black py-16 sm:py-20">
  <div class="absolute inset-0 opacity-[0.06]" style="background-image: linear-gradient(rgba(255,255,255,0.75) 2px, transparent 2px), linear-gradient(90deg, rgba(255,255,255,0.75) 2px, transparent 2px); background-size: 58px 58px;"></div>
  <div class="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#ff7a59] via-accent-gold to-cyan-400"></div>

  <div class="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-white">
    <!-- Flyer media + Kids Clay / Accent Gold content/CTA -->
  </div>
</section>
```

On the standalone events page, the lighter playful sand variant is acceptable because it opens after the events page header and before unrelated sections:

```astro
<section class="relative overflow-hidden bg-gradient-to-br from-[#fbf3ea] via-[#fff8ef] to-[#f4dfcf] py-16 sm:py-20">
  <div
    class="absolute inset-0 opacity-[0.2]"
    style="background-image: linear-gradient(rgba(255,255,255,0.75) 2px, transparent 2px), linear-gradient(90deg, rgba(255,255,255,0.75) 2px, transparent 2px); background-size: 58px 58px;"
  ></div>
  <div class="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#ff7a59] via-accent-gold to-cyan-400"></div>

  <div class="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
    <!-- Flyer media + Kids Clay (#c7602d) content/CTA -->
  </div>
</section>
```

#### Option D: Celebration / Cultural Observance Theme (Pride, Juneteenth)
Use this for celebration events or cultural observances where the moment carries its own palette but the site still needs LSP's warm, premium look. It is **currently carried by Celebrating Pride** (standalone `/pride` page + homepage lead spotlight + homepage Pride Teacher Spotlight + events featured section + links card, final Pride weekend, June 2026). It was previously carried by **Honoring Juneteenth** (passed June 21, 2026, retired from all placements; the standalone `/juneteenth` page and its `public/images/juneteenth/` assets were deleted) and before that by **Pride in the Park** (passed June 14, 2026). Keep it on hand for the next moment that ships its own palette.

- On the homepage, place the celebration spotlight immediately after the hero as a **light** section with a 1px themed top strip so the sequence stays Hero dark overlay -> observance light -> next dark.
- On a standalone page (events page or a dedicated route), a richer dark variant of the palette is acceptable because it opens after a light header and before later sections. Give the key section an `id` slug with `scroll-mt-28` so site banners can deep-link to it.
- Pair the lead palette color with white, accent gold, and supporting tones so the moment does not become one-note; reserve full multi-color gradients for thin accents (top strips, badges, day chips).
- Copy any supplied portrait flyer into `public/images/` (e.g. `public/images/<event-slug>.png`) so the homepage, event cards, links page, and event detail page do not depend on a remote image request.
- Portrait event flyers should declare `imageFrameClass: "aspect-[4/5]"` and `imageClass: "h-full w-full object-contain"` in `src/data/events.js` so `/events/[slug]` displays the full flyer instead of cropping it into a landscape frame.
- On `src/pages/links.astro`, event cards may use an optional `image` / `imageAlt` thumbnail in place of the default icon when a current event has a strong flyer or campaign visual.

**Honoring Juneteenth (June 2026, retired):** the standalone page (`src/pages/juneteenth.astro`) and its assets (`public/images/juneteenth/`) were deleted once the holiday passed and Pride took over the placements. Reusable lessons kept from that build:
- **Palette:** Pan-African red (`#e4392b`) + green (`#1e9e5a`), grounded with off-black and accent gold; thin red -> gold -> green top strips and red (Friday) / green (Saturday) day chips. On cream, run the heading gradient red -> Kids Clay (`#c7602d`) -> green (gold is too low-contrast for text on cream).
- **Standalone page pattern:** a richer **dark** variant of the celebration palette (the same shape `/pride` now uses), with a `#ways-to-show-up`-style anchor (`scroll-mt-28`) and a light closing tie-in to the schedule.
- **Mixed flyers + photos:** frame event images with `aspect-[3/2]` + `object-contain` on a subtle dark panel so flyer text is never cropped while photos still fill the frame.
- **Dual-cause banner:** `src/components/PrideTheme.astro` can run the banner as **two cross-fading slides** so overlapping observances each get an equal turn (it carried Pride + Juneteenth in mid-June 2026). Keep observance banners date-gated and self-removing.

**Celebrating Pride live implementation (final weekend, June 27-28, 2026):**
- **Palette:** the full six-stripe rainbow, used only for **thin accents** (top strips, the `lsp-pride-bar` rule, day chips, badges) so the page never goes one-note. Three shared helpers live in `src/styles/global.css` so the homepage and events placements share one source of truth: `.lsp-pride-bar` (rainbow hairline), `.lsp-pride-text-bright` (bright clipped-text rainbow for text on **dark** backgrounds, e.g. an off-black pill), and `.lsp-pride-text-deep` (deeper, saturated red->orange->green->blue->violet for headings on **cream**, where pale stops like yellow are illegible). The standalone page defines its own equivalents (`.pride-bar` / `.pride-text`) in its scoped block.
- **Standalone page** (`src/pages/pride.astro`): the richer **dark** variant (`bg-off-black`, white text). Hero with the Pride Month honoring statement, a honoring-statement card, a **"Amazing ways to show up"** grid of four Chicago weekend events (Proud to Run, Pride Pilates Party, Chicago Pride Parade, Back Lot Bash; each card carries a single Pride accent so the set spans the flag, with `#celebrate` anchor), the **Teacher Spotlight** swipeable decks (`#spotlight` anchor), and a closing LSP-schedule tie-in. Event facts were confirmed against each organizer's page and the section carries a confirm-before-you-go note.
- **Swipeable spotlight decks** (the marquee feature): two queer teachers (Luz Rodriguez she/her/ella, lizlates she/her), each rendered as a native scroll-snap card deck (`[data-deck]`) of the marketing team's designed Instagram Pride cards, paired with native context (name, pronouns chip, practice, bio, pull-quote, schedule chip, Book CTA) in an alternating two-column layout (`lg:order-*`). Native `scroll-snap-type: x mandatory` handles touch/trackpad; an inline script wires prev/next arrows, dot pagination (one dot per card, `i * track.clientWidth` paging), keyboard arrows on the focusable track, and disables arrows at the ends. Each card image carries full alt text transcribing its Q&A so the content is available to assistive tech and search.
- **Spotlight assets** (`public/images/pridespotlight/1.jpg` - `10.jpg`): the 10 supplied 1080x1350 PNG carousel cards (1-5 Luz, 6-10 lizlates) were converted to JPEG at 1000px wide / quality 82 via `sips` (6.5MB -> 2.1MB; no `cwebp`/libwebp available locally) and the PNGs removed, since the cards are photo+gradient composites that compress poorly as PNG. All deck images are `loading="lazy"` `decoding="async"`. The Luz/lizlates **cover** cards (`1.jpg`, `6.jpg`) double as the teaser media on the homepage and events Pride sections.
- **Homepage** (`src/pages/index.astro`): lead **Celebrating Pride** light spotlight (replacing Juneteenth; copy left + "this weekend" text list right, outside the zig-zag, CTA to `${base}pride`) and a **Pride Teacher Spotlight** light section (replacing Father's Day; the two cover cards on the left to preserve the zig-zag, two quote rows, CTA to `${base}pride#spotlight`). The events carousel's Father's Day card became a rainbow "Celebrate Pride with LSP" card.
- **Events page** (`src/pages/events.astro`): a **Celebrating Pride** light featured section (`id="pride-at-lsp"`, `scroll-mt-28`) replacing Father's Day, with the two cover cards, a 2x2 grid of the four weekend events, and CTAs to `/pride` and the schedule.
- **Links page** (`src/pages/links.astro`): first featured card, `color: "pride"` (rainbow badge, already-defined treatment), `icon: "heart"`, badge `This Weekend` / `Este Finde`, internal `target: "_self"` link to `${base}pride`. Replaced the retired Juneteenth and Father's Day cards.
- **Nav + mobile menu** (`src/components/Header.astro`): an elegant rainbow **"Pride 🏳️‍🌈"** link in the desktop nav (between Events and Impact; `.pride-nav-text` clipped-rainbow word) and a filled-rainbow **"Celebrate Pride"** card in the mobile menu (after Home). Both are gated behind `:global(html.pride-2026)` (set by `PrideTheme.astro` until the Pride end date), so the rainbow nav items **self-hide after June 30** with no manual takedown, even though the `/pride` page persists.
- **Banner** (`src/components/PrideTheme.astro`): the single remaining Pride slide links to `${base}pride` with a "Celebrate this weekend ->" CTA; the dual Juneteenth slide + its window-removal logic were deleted once Juneteenth passed.

#### Option E: Warm Sunset Event Theme (Father's Day)
Use this warm-light variant of Option B for community-celebration classes that are booked through the studio scheduler (not Zeffy). The first implementation was **Father's Day at LSP** (passed June 21, 2026, now retired from all placements: its homepage spotlight and events featured section became Pride sections, and its homepage carousel and links cards were swapped or removed). Keep this pattern on hand for the next studio-booked community-celebration class.

- On the homepage, place the spotlight immediately after the hero as the lead event, with the flyer on the **left** so it zig-zags with the WGN9 video on the right. Sunset gradient: `bg-gradient-to-br from-[#fdf3e7] via-white to-[#fbe7d2]` with an amber/gold top strip (`from-amber-500 via-accent-gold to-orange-400`), off-black text, and Kids Clay (`#c7602d`) accents.
- On the standalone events page, the same warm gradient opens after the light page header and before the dark Monday Miles section; the section carries `id="fathers-day-lsp"` with `scroll-mt-28`.
- CTAs route to the booking surfaces, not a ticketing page: a primary **Book Your Spot** button to `${base}schedule` plus secondary App Store / Google Play buttons.

#### Option F: Bright Daylight Festival Theme (Sweat Fest)
Use this **light-first** palette for Sweat Fest (Sat Aug 22, 2026) and any future all-day, high-energy community festival that needs to read as the opposite of the gala's dark luxe. First implemented July 2026 replacing Pride's placements; see the "July 2026: Pride retired, Sweat Fest added" note above for the reorder details on the homepage and events page.

**Identity.** Sweat Fest is deliberately the opposite of the gala's dark luxe: light-first everywhere except one closing exception (see below), warm and playful rather than moody.
- **Backgrounds:** light warm cream/sand, `bg-gradient-to-br from-[#fff8ef] via-white to-[#ffefe2]` family, white cards, off-black body text.
- **Sunrise arc gradient (thin accents only):** gold `#ffbd59` (sunrise/run) -> ember `#ff6b52` (midday/sweat) -> magenta `#e94f8a` (dusk/party). Use it only for `h-1` top strips, chips, badges, and buttons; never as a large fill or a dominant band, and never mix it with `.gala-foil` or the gala's Playfair/`font-display` serif.
- **Gradient text on light surfaces:** the signature sunrise stops are too pale to read as text on cream, so headings/wordmarks clip a **deepened** stop set instead: `#d47500 -> #e8452a -> #c81e63`. The day-arc mini-cards use matching solid deep colors keyed by phase: Run = deep gold `#b56400`, Sweat = deep ember `#d63d22`, Party = deep magenta `#c81e63`.
- **Motifs:** a soft sun-disc glow (blurred gold/magenta blobs), dotted/grid route lines at low opacity, rounded sticker-style chips (white or cream fill, colored border, `shadow-sm`) for tiers/day-phases/badges, and Rubik `font-extrabold uppercase` wordmarks.
- **Forbidden on Sweat Fest surfaces:** `.gala-foil`, `font-display`/Playfair, and dominant off-black bands (the gala's signature moves must stay exclusive to gala surfaces so the two identities read as opposites at a glance).
- **The one dusk exception:** the standalone `/sweatfest` page itself is permitted to close with a **dusk-toned** section (the Party phase, magenta-leaning) once the reader has already been carried through the light sunrise-to-midday arc, mirroring the day's own sunrise-to-night structure. Every other surface (homepage, events page, links card, carousel) stays light-only; there is no dusk variant anywhere except that closing section.
- **Tailwind v4 gotcha:** `shadow-[var(--x)]/NN` opacity-modifier syntax silently fails to apply. Use a literal hex value instead, e.g. `shadow-[#ff6b52]/25`, not `shadow-[var(--sweatfest-ember)]/25`.
- **Past-state poster copy:** `src/data/sweatFestPoster.js` reads `sweatFest.isPast` **at call time**, so the poster's ticket line flipped on its own once the festival passed: it now reads **"Relive the day on our website"** (was "Tickets available on our website") above the same underlined `latinasweatproject.com/sweatfest` URL. Re-rendering the poster after an event needs no edit, and the flag must stay read lazily so it is never baked in at import time.
- **Single source of truth:** `src/data/sweatFest.js` drives every surface (homepage teaser, events featured section, links card, `/sweatfest` page, graphics). Tickets are live through the shared `ticketsUrl`; venue remains **TBD** (`venueName: null`). Prices, times, and the day-arc copy come from the planning doc and should stay exact.
- **Volunteer application (`/sweatfest#volunteer`, July 2026):** The page carries a collapsed, LSP-styled native application between the day schedule and tickets. It posts directly to the public Google Form through a hidden response frame, so applicants never see an embedded Google UI; `sweatFestVolunteer` in `src/data/sweatFest.js` is the source of truth for the responder URL, entry ids, exact checkbox values, and acknowledgements. The copy must keep all three terms explicit: applying does not guarantee placement, the LSP team approves volunteers, and selected volunteers must attend required pre-event training. Availability is split into 2-hour shifts from 6:00 AM setup through 10:00 PM cleanup, and applicants are prompted to select every shift they can genuinely attend. Keep the direct Google Form fallback link visible and never rename a stored checkbox value on only one side—Google matches posted checkbox responses by exact option string.

#### Option G: Nightlife Collage Theme (Haus of LSP)
Use this **dark-first** identity for Haus of LSP, LSP's queer-centered event series, and its nights (first carried by **Summer Renaissance**, Sat Aug 1, 2026, 6-11 PM, LSP Studio · 949 W 16th St, Pilsen; all proceeds fund the **LSP Queer Scholarship**). The look is the series' printed flyer rebuilt in DOM: a queer nightlife scrapbook, deliberately the opposite of both the gala's black-tie foil and Sweat Fest's daylight print kit.

- **Backgrounds:** a dark plum room, `linear-gradient` from maroon `#3a1626` to plum `#241019` (tokens in `hausColors`, `src/data/hausOfLsp.js`), with violet `#a06bd8` and pink `#ff6fb5` radial glows. Never `bg-off-black` flat: the warmth of the plum is what separates a Haus section from a gala section at a glance.
- **Palette:** hot pink `#ff6fb5` (marker ink, CTAs), violet `#a06bd8` (photo wash, offset shadows), mint `#b8ecd2` (sticker trim + the scholarship callout, used sparingly), notebook paper `#f5f1e6`.
- **Typography:** `font-marker` (Permanent Marker, loaded in `Layout.astro`, declared in the `@theme` block) for display words and the handwritten schedule; body copy stays Rubik. Signature move: a two-tone marker title, pink glow word + `.haus-chrome` liquid-metal word.
- **Motifs (shared utilities in `global.css`):** `.haus-glow` (pink party-light text glow), `.haus-chrome` (chrome clipped-text), `.haus-tape` (clear packing tape), `.haus-note` (torn ruled notebook page, carries the "qué va a pasar?" schedule), `.haus-sticker` (white die-cut border), `.haus-halftone` (zine dot overlay), `.haus-disco` (disco ball, SVG supplied inline from `hausDiscoUri`), `.haus-btn` (hand-inked button, violet offset shadow, presses flat).
- **3D disco ball + light effects (`/hausoflsp` hero):** `HausDiscoBall.astro` renders a three.js mirror ball (instanced silver facets, RoomEnvironment reflections, orbiting pink/violet lights, glint sprites, volumetric beam cones) over the flat `.haus-disco` SVG, which remains the no-WebGL fallback. The page also carries `.haus-room-lights`, a fixed screen-blended overlay of tiled soft light speckles drifting across every section. **Photosensitivity rules for all Haus motion (keep these on any future effect):** no strobe or flicker anywhere; beam opacity breathes on 16-25s sine cycles capped at ~0.19; the speckle layers only translate (90s/150s per tile) and never animate opacity; glints are small, sparse, and staggered; `prefers-reduced-motion` gets a single static 3D frame, a still speckle field, and no sway.
- **Forbidden on Haus surfaces:** `.gala-foil`, `font-display`/Playfair, `font-slab`/Ultra, and the papel picado strip: each identity keeps its signature moves exclusive.
- **Single source of truth:** `src/data/hausOfLsp.js` drives every surface (homepage spotlight, events featured section, links card, `/hausoflsp` page, the carousel card). Ticketing/entry details are **TBD** (`ticketsUrl: null`, `ticketsOnSale: false`); until they flip, every primary CTA routes to the `/hausoflsp` page (or Instagram on the page itself) and the status stamp reads "Entry details announced soon". When entry goes live, set `ticketsUrl` + flip `ticketsOnSale` in that one file and every CTA becomes a Get Tickets link with `haus_ticket_click` tracking.
- **Series clarity:** every surface renders "Haus of LSP presents" above the event title and states the Queer Scholarship cause line, so the series brand and the fundraising purpose always travel with the event name.
- **Artist/performer sign-up (`/hausoflsp#artists`):** the Google Form ("Latina Sweat Project: Art Exhibit/Open Mic") restyled as an on-theme "sign-up sheet" on the torn note: marker labels, dashed handwriting blanks, sticker-chip radios. Entry ids live in `hausArtistForm` (`src/data/hausOfLsp.js`). **The form cannot be posted from the site**: its final question is a required Drive file upload (2+ art photos), which forces Google sign-in and has no public endpoint. So submit builds a pre-filled `viewform?usp=pp_url` URL (dates split into `entry.N_year/_month/_day`) and opens the real form for the upload + submit. Radio values must match Google's option strings exactly. The homepage Haus band carries a marker "P.S." link to the anchor.
- The first printed flyer's "949 W 19th St" was a typo: the venue is the LSP Studio, 949 W **16th** St. The site renders the corrected address everywhere, and the marketing team shipped corrected flyer art (2026-07-13) so the scans (`public/images/hausoflsp1.jpg` / `hausoflsp2.jpg`, converted from supplied PNGs to 1000px JPEGs per the pride-spotlight precedent) now match.

#### Option H: Candlelit Rose (Graduation / Milestone Recap Theme)
Use this **dark-warm** identity for milestone recaps of ceremonial community moments: first carried by **Graduation 2026** (YTT Class of 2025 + 2026, Friday Aug 7, 2026, LSP Studio). The look is derived from the night's own photography (a candlelit room washed in rose/orchid party light), deliberately distinct from the gala's navy-and-foil luxe, Sweat Fest's daylight print kit, and Haus's neon collage.

- **Backgrounds:** deep rose-ink gradients `#2b1520 -> #1e1216` (never flat black, never navy). Paired radial glows: candle gold `rgba(215,155,71,~0.2)` + orchid rose `rgba(224,140,184,~0.14)`.
- **Palette:** soft candle gold `#f0c57c` for accents/captions/kickers; deeper gold `#d79b47` reserved for CTA fills only; orchid rose `#e08cb8` for glows and sparing accent text; cream `#f6efe3` for all body/display text.
- **Typography:** display face is **Fraunces** (loaded globally in `Layout.astro`; weights ~450-650, italics for Spanish echoes and quotes). Rubik stays for labels/badges/body. **Playfair / `font-display` is forbidden on graduation surfaces** (gala-exclusive).
- **Elements:** NO thin hairline rules and NO gradient bars anywhere (those are gala signature moves). Dividers/ornaments are **candle-bokeh dot rows** (3-5 small glowing gold/rose dots at varying size/opacity), soft glow orbs, and generously rounded **cream keepsake photo mats** (large concentric radii). Pill badges are fine. A gold **class seal** (concentric rings + class years) is the ceremonial motif; the `/graduation` page also carries a one-off **lineage thread** SVG (gold-to-rose curve connecting cohort -> nearly 100 -> hundreds more).
- **Copy voice:** warm invitation, not stat-dumping (the "307 photos" count appears at most once per surface); bilingual EN with short ES echoes in Fraunces italic, feminine forms (maestras); no em-dashes. Copy must stay verifiable: the hands-on-heart moments were **guided breathwork** (never "pledge"/oath), there was no stage and no dance floor, and the studio's train murals are irrelevant background.
- **Placements (Aug 2026):** homepage dark spotlight + first carousel card, links feature card (`#graduation-card`) + "Grad 2026" highlight bubble (`hl_grad.png`), events recap band (`id="graduation-2026"`), and the repurposed public `/graduation` page (RSVP form retired; page removed from the sitemap exclusion list in `astro.config.mjs`). Share kit lives at `public/images/graduation/share/` (story, carousel-1..3, post) with curated photos at `public/images/graduation/g01-g16.jpg`.
- **Exception to identity exclusivity:** on the `/graduation` page's closing invitation section, the Sweat Fest and Gala cards each carry their **full own identity** (Option F daylight card; gala dark-luxe card with `.gala-foil` allowed inside that card only): event cards on another page act as ambassadors of their own brand.

#### Option I: Pop-Up Cream / Terracotta / Ink (Pop Up Week 1, Oct 5 to 11, 2026)
Campaign identity for LSP's pop-up classes after the 949 W 16th St studio closed (Sep 25, 2026), taken from the campaign IG graphics. **Not** the gala navy/gold look.
- **Palette** (`popUpWeek1.colors` in `src/data/popUpWeek1.js`): cream ground `#F3EDE4`, paper cards `#FDFBF7`, terracotta `#C4573A` (the big "sun" circle, day labels, kickers), ink `#1E1A17` (text, dark cards, pills), mustard `#E0A83A` (eyebrows/accents on ink only), muted `#6F6760` (instructor names, dates).
- **Type:** Rubik (`font-sans`) extra-bold/black, uppercase, tight tracking for display; venue names are **text lockups only** (no venue logos exist in the repo; never fabricate one). The LSP X mark sits in a white circle on the sun (`public/images/popup/lsp-x-mark.png`, from `scripts/mark_x_only.png`).
- **Location cards:** Chicago Art Department = white/paper card, Sanctuary Health = ink card, on every surface.
- **Copy rules:** instructor FULL names exactly as in the data file (MarianaTek roster; "Vero Quiñones" keeps the ñ, "Jay Pena" as written); the what-to-bring line is verbatim "Bring water and your mat, limited mats available for rent." (`popUpWeek1.matsLine`); never "free classes"; no em-dashes (en dash for date ranges).

**Pop Up Week 1 contract (Sep 28, 2026):**
- Single source of truth: `src/data/popUpWeek1.js` (`popUpWeek1` copy + ISO bounds, `popUpLocations` with sessions carrying ISO `startsAt`, `groupSessionsByDay`, `getPopUpPhase(now)` -> `upcoming | live | past`, `isPopUpLive`, `isPopUpActive`, `popUpTicketEventFor(url)`).
- Campaign page: **`/popup`** (`src/pages/popup.astro`): cream hero (eyebrow, headline, body, jump buttons), the two location cards with day-grouped sessions and a Zeffy CTA each, then an ink band with the blurb, support line, and change-of-plans line. OG image `public/images/popup/og-popup-week1.jpg` (1200x630) and the `/links` bubble `public/images/highlights/hl_popup.png` are rendered by `node scripts/render-popup-og.mjs` (sharp + SVG; formerly `render-popup-week1-og.mjs`).
- **Full schedule component (Oct 2, 2026):** the `/popup` LOCATIONS block (kicker, both location cards with chips, teachers, day-by-day sessions, Next up tags, No classes days, Zeffy CTA, Chicago Art Dept Finish Line cross-link) lives in `src/components/PopUpWeekSchedule.astro` (props `context`, `finishLineContext`, `hideWhenPast`), shared by `/popup` (contexts `popup_page` / `popup_finishline_crosslink`, unchanged, verified pixel-identical) and the studio transition section on `/schedule` + `/classes`. It does not include `PopUpWeekClient`; the host page must. Its markup must not be wrapped in a `{cond && (...)}` expression (that trims inline whitespace such as the space before the Next up tag).
- Shared pieces: `src/components/PopUpWeekBand.astro` (compact band: two mini-cards with "next up" line + Zeffy CTAs + link to /popup; `tone="light" | "dark"`) and `src/components/PopUpWeekClient.astro` (client script: next-up flagging via `data-popup-group` / `data-popup-starts`, and the auto-hide below).
- Placements while not past: homepage hero pill ("Pop Up Week 1 · Oct 5 – 11" -> /popup) and hero "Join a Class" -> /popup; a dark `PopUpWeekBand` **inside** section 8 "A New Chapter" (no new section, so alternation and zig-zag are unchanged); `PopUpWeekBand` above the MarianaTek widget on `/schedule` and `/classes`; `PopUpWeekBand` inside the light page header on `/events`; `/links` featured card `#popup-card` FIRST plus the first highlight bubble ("Pop Up Wk 1").
- **Auto-hide rule:** every surface checks `getPopUpPhase()` at build time and renders nothing (homepage hero falls back to the gala recap pill and `/schedule`) once past. Because the site is static, each surface also carries `data-popup-hide-when-past` (and the hero fallback pill `data-popup-show-when-past`, the Join button `data-popup-past-href`), so `PopUpWeekClient` hides them in the browser after `endsAtISO` (Oct 11, 23:59:59 CT) even without a rebuild. `/popup` stays up in the past phase: CTAs hide and "This week has wrapped" shows.
- Tracking: Zeffy CTAs are class registrations, so `data-conversion-event="class_booking_start"`, `data-conversion-provider="zeffy"`, `data-conversion-booking-path="popup_zeffy"`, `data-conversion-popup-location="chicago_art_department" | "sanctuary_health"`; contexts `popup_page`, `home_new_chapter_popup`, `schedule_popup_band`, `classes_popup_band`, `events_popup_strip`, `links_popup_card`. Internal links into /popup use `popup_page_click`. `getLinkConversionEvent` in `links.astro` special-cases the two exact ticket URLs.
- Stale-address cleanup in the same change: `/contact` no longer shows the 949 W 16th St address or map (now "Where to find us" -> /popup) and `/pricing`'s Pilsen tile points to /popup.
- **Instructor avatars (Sep 28, 2026):** faces, never guessed. Identity comes only from the slug of the full name in the data file (lowercased, ASCII-folded, spaces -> hyphens: "Vero Quiñones" -> `vero-quinones`); alt text is the full name. Data: each session keeps `instructors` (full-name strings, still what renders as text) and gains `people` (`instructorInfo(name)` -> `{ name, slug, initials, photo, photoSmall }`, photo paths relative to BASE_URL); `locationInstructors(loc)` returns the unique teachers per location. Names in `INSTRUCTORS_WITHOUT_PHOTO` (currently Rosa Ortega) get an initials circle (mustard `#E0A83A` ground, ink text). Component `src/components/PopUpAvatars.astro` (props `people`, `max`, `size`/`sizeSm`, `ring`, `bg`, `tone`) renders an overlapping stack (34% overlap, first face on top, "+N" ink/cream chip set 4px apart). **Ring rule:** the 2px ring is the colour of the surface the stack sits on (cream day tile `#F3EDE4` or paper card `#FDFBF7` on Chicago Art Dept; `#2B2723` day tile or ink `#1E1A17` on Sanctuary Health), so overlaps read as cut-outs. Placements: `/popup` session rows (28px phone / 36px desktop, under the time, names still wrap beside it), a "Your teachers this week · N" cluster on each location card (8 faces + "+N", 32/40px); `PopUpWeekBand` one cluster per mini-card (6 faces + "+N", 32/36px, no names). `/links` card rows intentionally have **no** avatars (the rows are 12px text on a ~340px card; faces would crowd them).
- **Avatar pipeline:** sources are MarianaTek profile photos in `marketing/popup-week1/instructors/<slug>.png` (transparent head-and-shoulders cutouts, house framing 1125x750 with the face box ~50% of frame height, top at ~22%). `python3 scripts/render-popup-instructor-avatars.py` (re-runnable) (1) turns any `<slug>.jpg` without a png into one via Apple Vision (`scripts/tools/cutout`, built from `scripts/cutout.swift`), clearing the backdrop film Vision leaves along the silhouette (backdrop-coloured pixels near the edge, luminance-matted grey hair gaps, colour decontamination against an inpainted backdrop field; no backdrop is ever synthesised), then crops to the house framing; (2) finds the face with OpenCV YuNet (`cv2.FaceDetectorYN`, model cached at `~/.cache/opencv-zoo/face_detection_yunet_2023mar.onnx`) and writes square transparent webps sized so the face box plus a 12% margin fits inside the inscribed circle: `public/images/popup/instructors/<slug>.webp` (320) and `<slug>-160.webp`. No face found -> alpha-bbox top-centre fallback (reported by the script; none fell back on Sep 28). To add a teacher: drop `<slug>.png` (or a studio `.jpg`) in the folder, rerun, and remove the name from `INSTRUCTORS_WITHOUT_PHOTO` if listed.
- Teardown after the week: remove the band/card/bubble/hero branches (or leave them; they are inert when past), keep `/popup` as the record until the next pop-up week replaces it.

**Pop Up Week 2 / multi-week (Oct 6, 2026):** Week 2 (Oct 12 to 18, same two locations, facts in `marketing/popup-week2/BRIEF.md`) reuses every Week 1 component; nothing was forked.
- Data model: `src/data/popUpShared.js` (instructor slug/initials/info, `makeSessionFactory(days)`, `locationInstructors`, `groupSessionsByDay` (a day's `note`, e.g. "Indigenous Peoples Day" on the Mon Oct 12 Chicago Art Dept classes, renders above that day's classes), `weekPhase(week, now)`); `src/data/popUpWeek1.js` keeps every export it had (re-exports the shared helpers) and adds `popUpWeek1Full`; `src/data/popUpWeek2.js` has the same shape (`popUpWeek2`, `popUpWeek2Locations`, `popUpWeek2Full`); `src/data/popUpWeeks.js` lists `popUpWeeks = [week1, week2]` (each `{ ...copy, locations }`) with `activePopUpWeeks(now)` (live + upcoming, in order), `currentPopUpWeek(now)` (live, else next upcoming, else null), `lastPopUpEndISO`, `popUpTicketEventFor(url)` across all weeks, and `popUpWeekWindow(weeks, i, { keepLast })`. Per-week fields: `id`, `number`, `datePill`, `throughLabel`, `trackingWeek` (Zeffy CTAs carry `data-conversion-popup-week="week_1" | "week_2"`), `ogImage`/`ogImageAlt`, `highlightImage`/`highlightLabel`. Week 3: add `popUpWeek3.js` and append it to `popUpWeeks`.
- Flip rule: surfaces render one copy per active week at build time, each with `popUpWeekWindow` attributes: `data-popup-show-after` (previous week's end) and `data-popup-hide-after` (own end) plus the build-time `hidden`. `PopUpWeekClient` applies the same window in the browser, so a build made during Week 1 shows only Week 2 from Mon Oct 12 with no rebuild. `data-popup-hide-when-past` is keyed on `lastPopUpEndISO` (Oct 18, 23:59:59 CT). A later week's location cards carry `data-popup-next-after` (previous week's end) so "Next up" never points into next week while this week has classes.
- Surfaces: compact ones show the CURRENT week only (homepage hero pill, `PopUpWeekBand` on the homepage A New Chapter band, `/pricing`, `/events`, `/links` `#popup-card` content and bubble, `hl_popup.png` then `hl_popup2.png`). `/popup` shows every week through the week switcher below (until Oct 7 it stacked the active weeks); the hero eyebrow, date pill and jump buttons flip with the week; title/OG describe the current week; after the last week the wrapped line shows and the last week's schedule stays as the record. `StudioTransitionSection` (`/schedule`, `/classes`) shows the same week switcher and uses `lastPopUpEndISO` for its past-safe copy and `data-transition-end`. The Chicago Art Dept Finish Line cross-link names only the Finish Line classes on or after that week's start (Week 2: Wed Oct 14).
- **Week switcher (Oct 7, 2026; replaces the stacked weeks):** `src/components/PopUpWeekSwitcher.astro` renders one `PopUpWeekSchedule` panel per entry of `popUpWeeks` (past weeks included) and shows ONE at a time. Header row: a round outlined arrow button, the week label ("Pop Up Week 2 · Oct 12 – 18"; two centred lines on phones), the other arrow; under the label a terracotta status tag ("This week" = live, "Next week" = starts within the coming calendar week, "Last week" = ended within the previous one, else "Coming up" / "Past week"; `floor((now - weekStart) / 7 days)`) and 6px dots. Arrows are real `<button>`s with aria-labels and `aria-disabled` (dimmed to 25%, focus stays) at the ends; Left/Right keys while focus is in the header row; a horizontal swipe (pointer events, 40px, mostly horizontal) that STARTS on the header row (`touch-action: pan-y`), so it never fights vertical scroll or the location carousel. Panels: `role="group"`, `aria-roledescription="week"`, `aria-label`, real `hidden` when not shown; 200 ms fade/slide in, none under reduced motion. **Default week** = first week not yet ended (live, else next upcoming), else the last week, computed at build time AND in the browser from each panel's `data-week-start/end`, so the Oct 11 to 12 flip needs no rebuild. A past week stays one tap back: its Zeffy CTAs hide (build time / `data-popup-hide-after`), its `wrappedLine` shows above the cards (`data-popup-show-after` = its end) and the teachers kicker reads "Your teachers · Oct 5 – 11". **URL state** (`urlState`, default on): `?week=2` or `#week-2` selects a week on load (`#week-N` also scrolls to the switcher); a hash naming a card anchor inside a week selects that week; switching rewrites the URL to `#week-N` via `history.replaceState` (drops `?week`, no scroll). The build-time default week keeps the plain card anchors (`#chicago-art-department`, `#sanctuary-health`, which the /popup hero jump buttons use), other weeks get `-week-N`; clicking an in-page link into a hidden week selects it first. Tracking: arrows carry `data-conversion-event="popup_week_switch"` (Layout's generic tracker) with `data-conversion-context` (`popup_page_week_switch`, `schedule_page_week_switch`, `classes_page_week_switch`), `-direction` and the destination `-popup-week`; a press on a disabled arrow sends nothing; swipe/keys call `window.trackConversion` with `method`. Used on `/popup` (h2 label) and in `StudioTransitionSection` on `/schedule` + `/classes` (h3, inside the cream panel, which carries `data-popup-hide-when-past`; the per-week eyebrow/headline/body there were dropped as duplicates of the section intro). The compact surfaces keep showing the current week only; their link to /popup now reads "All weeks and the full schedule" (`PopUpWeekBand`) / "All weeks on the pop-up page" (`/links`).
- **Weeks 3 and 4 (Oct 12, 2026):** `popUpWeek3.js` (Oct 19 – 25) and `popUpWeek4.js` (Oct 26 – Nov 1) join the list, so the switcher has four weeks and hide-when-past moves to Nov 1 23:59:59 CST. Day labels now come from `dayLabels()` in `popUpShared.js` (any date, "Nov 1"), and `startsAt` offsets from `chicagoOffset()` (Nov 1 is CST, -06:00); `closedDay("MM-DD")` builds a "No classes" row. Week 4 Chicago Art Dept is evening only (Oct 20, 2026: the 6:00 AM sessions were removed, leaving 6:00 PM Mon to Thu, 4 classes): Fri, Sat and Sun are simply not listed and a `noticeLine` says so. Mon Oct 26 6:00 PM (Courtney Luedke, Fabiola Saldaña) was then cancelled (Oct 27, 2026: `cancelled: true`, struck through), so Chicago Art Dept runs 3 classes, Tue to Thu 6:00 PM, with 3 teachers, and the notice reads "Evening classes only this week, 6:00 PM Tuesday to Thursday. Monday's class was cancelled." Sanctuary Health Sun Nov 1 8:00 PM Yoga Flow (Efren Ramirez Jr, Ariel Cervera) was cancelled too (Oct 28, 2026: `cancelled: true`, struck through), so Sanctuary runs 6 classes, its teachers row drops Efren and Ariel, and its `noticeLine` reads "Sunday's 8:00 PM class on Nov 1 is cancelled." The teachers kicker reads "Your teachers next week" only within 7 days of a week's start, else "Your teachers · <dates>". New teachers: Fabiola, Juanita, Gigi, Efren, Ariel (full roster names pending a MarianaTek lookup); bubbles `hl_popup3.png` / `hl_popup4.png`, OG `og-popup-week3.jpg` / `-week4.jpg`.
- **Three-location weeks (Oct 12, 2026):** Week 3 adds **Southside Social** (4432 S Ashland Ave, Back of the Yards; one class, Thu Oct 22 8 AM Yoga Sculpt, Andrea Fuentes; pay what you can, up to 40 mats) as a third `popUpWeek3Locations` entry: paper card like Chicago Art Dept, text lockup only (no venue logo). Surfaces never hardcode two: `locationsSummary(week)` in `popUpShared.js` gives the count copy ("Three locations" / "Tres lugares") and the neighborhoods (from `neighborhood`, else the `shortLabel` prefix: "Pilsen & Back of the Yards"), used by the schedule kicker, the `/popup` hero pill (now per week, flipping with the hero), the `PopUpWeekBand` body and the `/links` card eyebrow; Week 3 overrides `body` ("Three locations, one week"). `PopUpWeekSchedule` goes 3-up at lg (`pu-loc-scroller--3`: narrower time column, slightly smaller lockup) and keeps 2-up for two-location weeks; the phone toggle gets one segment per location and uses each location's short `toggleLabel` ("Art Dept" / "Sanctuary" / "Southside") when there are three. `PopUpWeekBand` mini-cards go 3-up at lg. A single-class location's foot reads "1 class · 45 min". `/checkin` lists it under Week 3 with its own signed Zeffy check-in link (form `lsp-at-southside-social`, id 75ebd835-7d20-4318-a9d4-ae1f71a0275b).
- **Coverage pass (Oct 12, 2026; audit in `marketing/popup-week3-4/COVERAGE-AUDIT.md`):** (1) `headline` is per week (Week 3: "LSP Pop Up · Pilsen & Back of the Yards"); `/popup` renders one windowed headline + body per week inside the single h1 / p, `/links` reads `week.headline` (two block lines when long). (2) `PopUpWeekBand` uses "This week LSP is pop-up" for every later windowed band (they only show while live) and adds a **"Coming up"** line for the next week in `popUpWeeks` -> `/popup?week=N` (context `<context>_next_week`); `/links` card has the same line (`links_popup_card_next_week`). (3) Homepage events carousel leads with a windowed Pop Up week card (the week's OG image, `home_events_carousel_popup`); the dots script skips cards outside their `data-popup-show-after` / `-hide-after` window. (4) Nav: "Pop-Ups" (desktop, after Classes), "Pop-Up Classes" (mobile menu, footer) -> /popup while `isPopUpSeriesActive()` at build time. (5) `/finishline`: past events drop their hero jump button (build + `data-finishline-past-at`); the closing band points to /popup while pop-ups are not past. (6) `/links` Spanish dates are month-aware (`26 Oct – 1 Nov`, `Dom 1 Nov`). (7) Generic "around/across Pilsen" lines read "around Pilsen and nearby" (transition.js, /popup, /contact, /pricing, homepage). (8) `render-popup-og.mjs` draws a three-venue row (kicker from `locationsSummary`, two-line text lockups) for three-location weeks; two-location weeks are byte-identical. Title / description / OG on /popup stay build-time (no scheduled rebuild).
- **Phone location carousel (below md, 768px):** inside each `PopUpWeekSchedule`, the two cards become a native horizontal snap scroller (`scroll-snap-type: x mandatory`, one card per width, no scrollbar, the deep card shadow dropped because the scroller would clip it) under a two-button segmented toggle ("Chicago Art Dept" / "Sanctuary Health", ink pill = `aria-pressed`) that replaces the "Two locations" kicker on phones. The toggle scrolls to the card; an IntersectionObserver (60%) keeps it in step with swipes; the scroller takes the active card's height (ResizeObserver) so the shorter card leaves no gap. md and up: unchanged (stacked, side by side from lg), toggle hidden. Week and location are independent axes: week = header row arrows/swipe, location = toggle/swipe on the cards.
- **Cancelled classes (Oct 9, 2026):** a session can be cancelled without deleting it: `session(..., { cancelled: true })` (trailing options object of `makeSessionFactory`). `/popup` (and `/schedule`, `/classes`) render it in its day with time and class struck through and dimmed, a terracotta "Cancelled" tag and no avatars/names; `/links` rows likewise. It never gets `data-popup-starts`, so it is never "Next up" (cards, `PopUpWeekBand` next-up line, `/links`), and `activeSessions(loc)` / `locationInstructors` / `sessionCount` leave it out of the teachers rows and class counts (never use `loc.sessions.length`). A day with only cancelled classes still shows. A location may carry `noticeLine`, shown on its card above the classes while the week is not past (first use: CAD Sun Oct 11 10 AM, marathon day).
- OG + bubble: `node scripts/render-popup-og.mjs [N] [--out dir]` (replaces `render-popup-week1-og.mjs`; Week 1 output is byte-identical) writes `public/images/popup/og-popup-weekN.jpg` and the week's highlight bubble.

- **Pop-up class check-in, `/checkin` (Oct 12, 2026):** the Supabase volunteer shift check-in (`CheckInApp.svelte`, the old `/checkin` kiosk) is paused during the pop-up era behind `showVolunteerCheckIn = false` in `src/data/volunteerCheckIn.js`; flipping it to `true` restores the shift check-in at `/checkin` unchanged (code kept in the repo). While off, `/checkin` is a volunteer-only page (noindex, not in the nav, not on `/links`, excluded from the sitemap, no passcode): short steps (open today's location, find the attendee by name, tap check in; missing names -> collab@latinasweatproject.com), then for each week in `popUpWeeks` one big button per location (Chicago Art Dept paper, Sanctuary Health ink) that opens that week's Zeffy check-in manager, plus Collective Finish Line classes inside the week (Wed Oct 14). Current week first; later weeks under "Coming up", ended weeks under "Past weeks" (`<details>`), re-sorted in the browser from `data-week-start/end`; a "Today · 6:00 AM" line from each location's sessions. Data: each location (and the Oct 14 Finish Line event) carries `checkInFormId` + `checkInUrl: zeffyCheckInUrl(id)`; the URL pattern lives ONLY in `zeffyCheckInUrl` in `src/data/popUpShared.js` (placeholder `https://www.zeffy.com/en-US/o/check-in/<formId>`, to verify). An empty id renders a disabled "Link coming" button. Weeks 3 and 4 spread Week 2's location bases, so they must set their own ids. Component: `src/components/PopUpCheckInWeek.astro`.

- **Fall events at La Villita Park (Oct 20, 2026):** three Zeffy ticketed events at 2800 S Sacramento Ave: Kids Halloween Yoga (Sat Oct 31, 10:30 – 11:00 AM, free registration), Live Banda Pilates + Yoga Sculpt (Sat Oct 31, 12:30 – 1:00 PM, $15, Banda La Enkantadora live, instructors NOT named) and LSP Día de los Muertos (Sun Nov 1, from 4:00 PM, $20 General Admission). Single source: `src/data/fallEvents.js` (facts from `marketing/fall-events/BRIEF.md`; `dateISO` start/end in -05:00 / -06:00, venue, address, `mapsUrl`, `priceLine`, `ticketsUrl`, `checkInFormId` + signed `checkInUrl`, banner paths, description, `runOfShow` with first names only, `isPast()`, `fallCrossLinkLines(week)`, `fallConversionAttrs(e, context)`; its header lists the open questions: banner 3800 vs Zeffy 2800 address, DDLM 9 PM vs "8PM END" so only the start time is printed, 30-minute Banda class, unnamed instructors, kids age/registration rule). Banners (Zeffy art, 800x800 webp + jpg) in `public/images/events/fall-2026/`. Components: `FallEventCard.astro` (variant `events` | `carousel`; Option I paper card, DDLM card in the /diadelosmuertos black + #FF7A1A look) and `FallEventsClient.astro` (hides `[data-fall-past-at]` in the browser). Surfaces: `/events` cream section `#fall-events` after the header (anchors per event id); homepage `#events-carousel` three cards after the current Pop Up week card (`data-fall-end`, the dots script skips them once past); `/links` `#halloween-card` (Oct 31 double-header, both Zeffy forms) and `#ddlm-card` (Zeffy ticket form first, then /diadelosmuertos) right after `#popup-card`; an "Also this week" line -> `/events#fall-events` under the location cards in `PopUpWeekSchedule` and in `PopUpWeekBand` for the week that contains them (Week 4); `/checkin` "Fall events" group under the current week (`PopUpCheckInWeek sortable={false}`, hidden after the last link expires Nov 2, 9 PM CST); `/diadelosmuertos` now leads with the Zeffy ticket CTA, real facts (date, 4:00 PM, La Villita Park, address, $20) and a Program section; volunteer form unchanged. Tracking: Oct 31 CTAs `class_booking_start`, DDLM `ddlm_ticket_click`, provider `zeffy`, booking path `fall_events_zeffy`.

#### Option J: Collective Finish Line Torn-Paper / Marigold (The Collective Finish Line, Oct 5 – 14, 2026)
Campaign identity for LSP's three-part Chicago Marathon series, translated from the Canva flyer (and the Zeffy cover in `marketing/collective-finish-line/render-cfl-cover.mjs`). **Not** gala navy/gold and **not** the pop-up terracotta.
- **Palette** (`collectiveFinishLine.colors` in `src/data/collectiveFinishLine.js`): paper ground `#F0F0EC`, cream sheet `#F7F6F1`, charcoal `#484848` (headline, text, CTAs, date pills), marigold `#EFBD62` ("What to expect" box, cheer-zone card, accents on charcoal), taupe `#B0A090` (the LSP tag; `#7D6F60` is the darker taupe used for small eyebrow text so it passes contrast), white (pills), tape grey `#9A9A9A` at 70% opacity.
- **Look:** cream torn-paper sheets (deckle / ticket-stub top edge via `finishLineTornClip(seed, steps, depth)` from the data file, applied as `clip-path`; the soft shadow sits on a wrapper as `filter: drop-shadow()` because clip-path clips box-shadow), grey tape strips at the corners, a huge heavy charcoal headline in three stacked lines ("The / Collective / Finish Line", tight tracking), a marigold rounded box "WHAT TO EXPECT:" holding slightly tilted white pill chips ("Yoga Flow", "Community", "Motivational talk by seasoned runners"), and a taupe tag with the white LSP X mark (`public/images/popup/lsp-x-mark.png` with `brightness(0) invert(1)`) plus "The Latina Sweat Project".
- **Type:** Poppins 500 to 900 loads on `/finishline` only, through Layout's named `head` slot (`<Fragment slot="head"><link ...Poppins...></Fragment>`). Every Finish Line surface declares `font-family: "Poppins", var(--font-sans)`, so off-page placements (homepage, `/events`, `/links`, `/popup`) fall back to the already-loaded Rubik 800 without a second font request.
- **Photos:** the whole flyer is shown as a pinned poster (`public/images/finishline/flyer.webp` + `flyer.jpg`, 1500x2000, white mat, tape, 1.5 to 2 degree tilt). Never crop faces out of it, never caption who is pictured.
- **Copy rules:** instructor full names exactly "Ruthie Maldonado-Delwiche" (Oct 5) and "Monica Ortiz" (Oct 14); what-to-bring verbatim "Bring water and your mat, limited mats available for rent."; never "free classes"; no em dashes (en dash for ranges, "Oct 5 – 14"). Do not mention internal logistics for the cheer zone (e.g. restroom plans).

**The Collective Finish Line contract (Sep 30, 2026):**
- Facts (verified against the live Zeffy forms Sep 30, 2026): Mon Oct 5, 7:00 – 7:45 PM, Pre-Marathon Yoga Flow with Ruthie Maldonado-Delwiche at Chicago Art Department, 1926 S Halsted St (replaces Monday Miles that night; closes with palo santo); Sun Oct 11 (marathon day) cheer zone at 18th & Peoria, all day, no ticket; Wed Oct 14, 7:00 – 7:45 PM, Post-Marathon Restorative Flow with Monica Ortiz at Chicago Art Department. Both classes: General Admission, pay what you can (suggested $10), 70 mats, 45 minutes, one ticket = one space. Zeffy: `collective-finish-line-pre-marathon-yoga-flow` and `collective-finish-line-post-marathon-restorative-flow` (direct links, never iframes).
- Single source of truth: `src/data/collectiveFinishLine.js` (`collectiveFinishLine` copy, palette, ISO bounds; `finishLineEvents` with `id`, `kind` `"class" | "cheer"`, `date`, `startsAtISO` / `endsAtISO` in `-05:00`, day/date/time labels (+ ES), `title`, `instructor` (null for cheer), `description`, venue/address/`mapsUrl`, `ticketsUrl` (null for cheer), `trackingKey`, and a per-event `isPast(now)`; `finishLineClasses`; `getFinishLinePhase(now)` -> `upcoming | live | past` (live = Oct 5 00:00 to Oct 14 23:59:59 CT); `isFinishLineActive`; `nextFinishLineEvent(now)`; `finishLineTicketEventFor(url)`; `finishLineTornClip`).
- Campaign page **`/finishline`** (`src/pages/finishline.astro`): hero = torn sheet (taupe tag, eyebrow, three-line headline, flyer supporting line, cheer line, date pills "Oct 5 · Oct 11 · Oct 14", three jump CTAs) beside the pinned poster on desktop (below on phones); marigold "What to expect" box; three event cards in date order (big day/date, time, title, "with <instructor>", description, Google Maps address link, chips "Pay what you can · suggested $10" / "70 mats" / "45 min", the bring line, charcoal "Reserve your mat" Zeffy CTA; the cheer card is marigold, says "No ticket needed", and its only button opens Maps); charcoal closing band with the support line, change-of-plans line (mailto) and GA line. OG `public/images/finishline/og-finishline.jpg` (1200x630) and the `/links` bubble `public/images/highlights/hl_finishline.png` (420x420, same footprint as `hl_popup.png`) come from `node scripts/render-finishline-og.mjs` (sharp + SVG, lsp-event-graphics helpers; also writes `flyer.jpg` from `flyer.webp`).
- Shared pieces: `src/components/FinishLineBand.astro` (props `context`, `tone="light" | "dark"`, `heading`, `bare`; eyebrow, heading "The Collective Finish Line · Marathon week", three mini-rows date · title · instructor with Zeffy CTAs for the two classes, link to /finishline; renders nothing when past) and `src/components/FinishLineClient.astro` (client script).
- Placements while not past: homepage section 7 Monday Miles gets a small note inside its copy column, "Mon Oct 5: Monday Miles becomes the Collective Finish Line pre-marathon flow" with the Oct 5 Zeffy CTA and a /finishline link (no new section; cadence unchanged; it hides once the Oct 5 class has happened); homepage `#events-carousel` gets a Collective Finish Line card FIRST (a `div` direct child with the OG image, a /finishline link and both Zeffy CTAs; `data-finishline-end` lets the carousel dots script skip it once past); `/events` gets a featured section `#finishline` right after the page header (paper ground whose torn top edge overlaps the light header by 14px as the seam; poster LEFT, headline + pills + `FinishLineBand bare` RIGHT; the light-header -> paper junction is the documented exception, the dark gala recap follows); `/links` `#finishline-card` SECOND (after `#popup-card`, before `#gala-card`) plus the "Finish Line" bubble second in the stories bar; `/popup` gets a marigold cross-link row at the foot of the Chicago Art Department card ("Also at Chicago Art Dept: The Collective Finish Line, Mon Oct 5 & Wed Oct 14 · 7 PM" -> /finishline); `404.astro` exact-match redirects `/finishline`, `/collectivefinishline`, `/finish-line`, `/marathon` (any case, trailing slash ok) -> `/finishline`.
- **Auto-hide rule:** every surface checks `getFinishLinePhase()` (and, per event, `ev.isPast()`) at build time. Because the site is static, surfaces also carry `data-finishline-hide-when-past` (series over after `endsAtISO`), `data-finishline-show-when-past` (the `/finishline` wrapped note), `data-finishline-past-at="<ISO>"` (hidden once that event has ended: class CTAs, the Monday Miles note), `data-finishline-show-past-at="<ISO>"` (the "This one has happened" label) and `data-finishline-event-end="<ISO>"` (container gets `data-finishline-done="true"`, which CSS dims). `FinishLineClient` applies them in the browser even without a rebuild. `/finishline` stays up in the past phase as the record.
- Tracking: Zeffy CTAs are class registrations: `data-conversion-event="class_booking_start"`, `data-conversion-provider="zeffy"`, `data-conversion-booking-path="finishline_zeffy"`, `data-conversion-finishline-event="oct5_flow" | "oct14_restorative"` (GA4 param `finishline_event`); contexts `finishline_page`, `home_monday_miles_finishline`, `home_events_carousel_finishline`, `events_finishline`, `links_finishline_card`. Internal links into /finishline use `finishline_page_click` (contexts as above plus `popup_finishline_crosslink`). `getLinkConversionEvent` / `getLinkBookingPath` in `links.astro` special-case the two exact Zeffy URLs via `finishLineTicketEventFor`.
- **Donation block (Sep 30, 2026; evergreen):** `/finishline` carries a donation section `#support` between the three event cards and the closing charcoal band: a taped marigold torn sheet (`finishLineTornClip(43, 56, 12)`) with a charcoal eyebrow pill, a heavy charcoal Poppins 900 headline, the mission body, and a cream inset box holding the ask line and a big charcoal "Support the mission" pill CTA (heart icon) plus a small "Opens our donation form on Zeffy" note. Copy source: `collectiveFinishLine.donate` (`eyebrow`, `headline`, `body`, `askLine`, `ctaLabel`, `ctaNote`, `path`, plus `linksLine` / `linksLineEs` / `linksCtaLabel` / `linksCtaLabelEs` for /links). URL: `${base}donate` (the site's `/donate` redirect to the general Zeffy form, like every other donate link; same tab). Tracking: `data-conversion-event="donation_click"`, `data-conversion-provider="zeffy"`, `data-conversion-context="finishline_page"` (the `/links` `#finishline-card` also carries a lighter dashed-rule line with a small EN/ES "Support the mission / Apoya la misión" text link, context `links_finishline_card`). **Evergreen rule:** the `/finishline` donation section never carries `data-finishline-hide-when-past` or a phase check; it stays after Oct 14 while the event CTAs hide (the `/links` line lives inside the card, so it leaves with the card after Oct 14). Copy rules as above: no em dashes, never "free classes", keep the "LSP's next home" clause to one mention.
- Teardown after Oct 14: every branch is inert when past (build or browser), so removal is optional; when tidying, drop the homepage note + carousel card, the `/events` section, the `/links` card + bubble (re-stagger delays), the `/popup` cross-link, and move this contract to a "retired" note. Keep `/finishline` and its 404 aliases as the record.

### Alternating Media Sides on the Homepage
Beyond alternating section backgrounds, two-column event spotlights on `src/pages/index.astro` should also alternate which side the graphic/flyer sits on as the user scrolls. Consecutive spotlights must not stack their media on the same edge, because a repeated image-left, image-left rhythm reads as a rigid template and flattens the page. Letting the photo swing left, then right, then left creates a zig-zag reading path that keeps the eye moving and feels more intentionally designed.

Implementation notes:
- Control desktop placement with utility classes rather than reordering the markup, so the natural DOM order is preserved for mobile and assistive tech. Grid spotlights use `lg:order-*` on the two children; flex spotlights use `md:flex-row-reverse` (this is how 40 Under 40 is flipped to media-right).
- Keep the text column readable on the side it lands on by pairing `lg:text-left` / `lg:text-right` and `justify-center lg:justify-start` / `lg:justify-end` as needed.
- The Father's Day spotlight places its flyer on the **left** (copy on the right) so it zig-zags with the WGN9 video on the right directly below it.
- Current desktop media rhythm (Nov 27, 2026): Our new home photo on the right, the Giving Tuesday mat floor on the left, the Holiday Gift Drive tree photo on the left (two lefts in a row only until the Giving Tuesday band steps back on Dec 3; from then the rhythm is right, left, right again), the Posadas save-the-date on the right, then the September rhythm below. September 2026 rhythm (left/right/left/right/left/right): gala atrium photo on the left, ABC7 Windy City Weekend player on the right (it took over the WGN9 slot on Sep 26, 2026), Monday Miles tee on the left, 40 Under 40 flyer on the right, Monday Miles visual on the left, and the Studio / Grand Opening image on the right. (The recap band, the events carousel, Instagram, and Press are card grids or feeds, not media spotlights, so they do not affect the zig-zag.)

Event and section change checklist:
- Whenever an event is added, removed, expired, or promoted, update every affected placement in the same change: `src/pages/index.astro`, `src/pages/events.astro`, `src/pages/links.astro`, carousel cards, and `design.md` when applicable.
- After adding or removing any homepage section, re-audit the section background cadence so adjacent full-width sections do not accidentally share the same light or dark treatment unless the exception is intentional and documented here.
- After adding or removing any two-column homepage spotlight, re-audit the desktop media-side zig-zag and update the placement classes as needed (`lg:order-*` for grid spotlights, `md:flex-row-reverse` for flex spotlights).
- When changing the homepage events carousel, keep each event card as a direct child of `#events-carousel` so the generated pagination dots stay in sync with the card count.

Father's Day at LSP functional contract:
- Booking: this is a studio class, not a Zeffy event. CTAs route to `${base}schedule` and to the LSP Studio app (iOS `https://apps.apple.com/us/app/lsp-studio/id6755971141`, Android `https://play.google.com/store/apps/details?id=com.marianatek.latinasweatproject&hl=en_US`). There is no ticketing URL.
- Event graphic: `public/images/fathers-day-lsp.png`, the supplied portrait sunset flyer (father and child silhouette) copied into the local public asset directory so no placement depends on a remote request.
- Event date/time: Sunday, June 21, 2026, 10:30 AM. The class is **Father's Day Strength Training & Flow**. All levels welcome.
- Venue: LSP Studio, 949 W 16th St, Chicago.
- Required placements while upcoming: homepage spotlight after the hero (lead event, warm sunset light, flyer left), first homepage events carousel card, first `links` card, and the top featured section on `src/pages/events.astro` (with the `fathers-day-lsp` anchor id). It is a one-time class, so it is **not** added to `src/data/events.js` (that file backs evergreen `/events/[slug]` pages only).
- Tracking: the schedule CTA uses `class_booking_start` with `data-conversion-booking-path="schedule_page"`; the app buttons use `app_download_click` with `data-conversion-platform="ios"` / `"android"`. Context is `home_fathers_day` / `events_fathers_day`.
- The homepage should preserve the lower-page contrast sequence: Grand Opening dark, Monday Miles light, Instagram dark, Events carousel light, Press light (the carousel -> Press pair is the parked light/light junction noted above).

---

## 📱 3. The Linktree-esque Social Hub (`src/pages/links.astro`)

The Links page is a crucial portal, housed directly in LSP's social media bios (e.g., Instagram). It is designed to act as an immersive, mobile-first "Linktree" that drives immediate actions like class booking, event signups, and newsletters.

**Page section order (Sep 2026: the live ticketed event leads, then recaps in reverse-chronological order):** profile header, language toggle, Highlight Stories bar, then the four event feature cards: the **Gala feature card** (`#gala-card`, Sep 25, first while full-evening tickets are on sale; it carries a gold `data-gala-days-left` chip, an EN/ES two-tile price spotlight from `galaTickets.tiers`, an **inline bilingual `GalaTicketDeadline` module** between the price tiles and the closing `statusLabel` line, and the `galaTeaser.statusLabel` sign-off; the module's gold CTA is the card's only ticket ask, so the old bottom "Get Your Full-Night Gala Ticket" button was removed), the **Chicago Reader feature card** (`#reader-card`, Aug 21 story), the **Graduation 2026 card** (`#graduation-card`, Aug 7 recap, Option H), and the **Sweat Fest feature card** (`#sweatfest-card`, Aug 22 recap), then the main Quick Links list, then newsletter and app-download sections. The Highlight Stories bar mirrors the same order: Gala 2026 -> Reader -> Grad 2026 -> Sweat Fest bubbles anchor to their cards, followed by the evergreen WGN, YTT 2025, Therapy, and App bubbles. Card `animation-delay` values are re-staggered to DOM order whenever the cards are reordered. **Sep 28, 2026:** the **Pop Up Week 1 card** (`#popup-card`, Oct 5 to 11, Option I) now leads all feature cards and the "Pop Up Wk 1" bubble leads the Highlight Stories bar (both auto-hide after Oct 11); the six cards run Pop Up -> Gala -> ABC7 -> Reader -> Graduation -> Sweat Fest at 80, 92, 104, 116, 128, 140 ms. **Sep 30, 2026:** **The Collective Finish Line card** (`#finishline-card`, Oct 5 – 14, Option J) sits SECOND, right after Pop Up Week 1, and its "Finish Line" bubble (`hl_finishline.png`) is second in the Highlight Stories bar (both auto-hide after Oct 14); the seven cards now run Pop Up -> Finish Line -> Gala -> ABC7 -> Reader -> Graduation -> Sweat Fest at 80, 90, 100, 110, 120, 130, 140 ms. **Sep 26, 2026:** the ABC7 Windy City Weekend card (`#abc7-card`, see the September 26 note in section 2) now sits between the gala card and the Reader card, with a "📺 ABC7" bubble second in the bar; the five cards ran Gala -> ABC7 -> Reader -> Graduation -> Sweat Fest at 80, 95, 110, 125, 140 ms until Sep 28.

**Nov 19, 2026: the upcoming campaigns lead.** LSP Giving Tuesday (Dec 1) and LSP Posadas (Dec 19) are the only upcoming dated items, so their cards lead the stack in date order, ahead of the recaps and the evergreen opening card: **`#givingtuesday-card`** (`src/components/GivingTuesdayLinksCard.astro`, 66 ms) -> **`#posada-card`** (`src/components/PosadaLinksCard.astro`, 69 ms) -> `#ribbon-card` (until Nov 30) -> `#studio-card` (`OpeningLinksCard`) -> `#ddlm-card` -> the rest as before. The highlights bar leads the same way: **"Giving Tuesday"** (`hl_givingtuesday.png`: the campaign's yellow floor with mats drawn as on `MatFloor.svelte`) -> **"Posadas"** (`hl_posadas.jpg`: a plain crop of the circled 19 from the team's save-the-date) -> Ribbon Cutting -> New Studio -> DDLM 2026 -> ... Both covers come from `node scripts/render-campaign-bubbles.mjs` (sharp, no generated imagery). Each card is self-contained: every visible string is a `.lang-en` / `.lang-es` pair, and because the page's toggle CSS in `links.astro` is scoped, each component carries its own `:global(.lang-active-es)` rules (as `DdlmSurveyCta` and `Abc7Segment` do). Proper names stay in English in both languages: LSP Giving Tuesday, Giving Tuesday, LSP Posadas, Posada Craft Days, Community Grand Opening, Mural Park. The cards and their bubbles step back by themselves (see the Giving Tuesday and Posada Craft Days sections). Fixed the same day: `OpeningLinksCard.astro` used to rely on `links.astro`'s scoped toggle rules, so its Spanish spans never showed (it read in English with ES selected); it now carries its own `:global(.lang-active-es) .olc` rules like the other cards. A quick check for any new card: with ES selected, no `.lang-es` inside `.links-page` should compute to `display: none` and no `.lang-en` should be visible. Later on Nov 19 the Giving Tuesday card gained the instructors' top five race between its floor and button (bilingual, absent with no gap until three people have raised money; see the Giving Tuesday section, "Homepage and `/links` placements"); it passes this check.

**Post-gala recap (Sep 26, 2026):** `#gala-card` keeps its first position (newest story), its black-tie stationery shell, and its `animation-delay: 80ms` stagger, but is now a bilingual recap card: an "Annual Gala 2026 / Gala Anual 2026" eyebrow with a gold "Recap / Recap" chip (replacing the `data-gala-days-left` chip), the date line, the local 4:5 recap photo with the foil "Gracias, comunidad" heading over it, the `galaRecapCard` EN blurb with its one-line ES counterpart, the three aggregate stats as small gold-keyline tiles (ES labels: "recaudados esa noche", "paletas levantadas", "fotos"), and ONE gold CTA "See the photos / Ver las fotos" -> `/gala#photos` (`gala_recap_click` / `links_gala_recap`). The price spotlight, the tier note, the inline `GalaTicketDeadline`, and the `galaDaysLeft*` frontmatter were removed. Every visible string carries a `.lang-en` / `.lang-es` pair. The "Gala 2026" highlight bubble still anchors to `#gala-card`.

**Sweat Fest feature card (bright treatment, July 2026):** restyled from its original dark-luxe treatment to the Option F bright daylight-festival identity so it visually contrasts the dark gala card directly above it: a cream gradient background (`from-[#fff8ef] via-white to-[#ffefe2]`) with a sunrise -> ember -> magenta `h-1` top strip, off-black text, the deep-stop gradient wordmark, sticker-style white ticket-tier tiles, the square art (`sweatFestArt.square.src`) in a soft warm frame, and a sunrise-gradient "Explore Sweat Fest" CTA with a hex-value drop shadow (`shadow-[#ff6b52]/25`, not `shadow-[var()]/NN`, which silently fails under Tailwind v4). Kept exactly as before: the card's id (`sweatfest-card`), `scroll-mt-24`, its position among the feature cards ahead of the Quick Links divider, its `sweatfest_explore_click` conversion attrs, and every one of its 14 EN/14 ES `lang-en`/`lang-es` span pairs (styling changed only; no copy was restructured). The Highlight Stories bar's "Sweat Fest" bubble still anchors to `#sweatfest-card`.

### Bilingual Integration & Content Architecture
All content (titles, descriptions, and badges) inside both the main `links` list and the `highlights` array supports nested `{ en, es }` localization objects.

#### Standard Operating Procedure for Adding New Links
To add, edit, or highlight links, modify the `links` array inside the frontmatter:

```typescript
// Location: src/pages/links.astro
const links = [
  {
    title: {
      en: "📢 Event or Page Title",
      es: "📢 Título del Evento o Página"
    },
    description: {
      en: "Detailed, brief 1-2 sentence description explaining the value proposition.",
      es: "Descripción breve de 1 o 2 oraciones que explique el valor del evento."
    },
    url: `${base}your-target-slug`, // Use base prefix for internal routes, or direct URL for external
    color: "teal", // Options: "teal" | "blue" | "sky" | "wish" | "green" | "indigo" | "amber" | "vibrant-pink" | "gold" | "pride"
    icon: "calendar", // Options: "calendar" | "heart" | "mind" | "globe" | "star" | "health" | "leaf" | "yoga" | "tv"
    badge: {
      en: "New / Date", // Optional: text string displaying on top-right badge
      es: "Nuevo / Fecha"
    },
    featured: true, // Optional: applies a glowing border, custom shadows, and elevated scaling
  }
];
```

> [!IMPORTANT]
> **The Chronological Ordering Rule:** 
> Links must always be ordered chronologically to ensure maximum community conversion:
> 1. **Upcoming Event/Campaign Links** (with active dates or deadlines) come FIRST.
> 2. **Recurring, Constant, or Undated Links** (e.g., Class Schedule, Main Website, App Downloads) come SECOND.
> 3. **Past Events** must be removed or moved to the bottom of the list.

Current active event links (chronological): none at present in the `links` array itself (the **Celebrating Pride / Celebrando el Orgullo** card was removed in July 2026 once Pride Month passed, and the **YTT '26 Trio** card was deleted in September 2026 once that series ended). The Gala, Reader, Graduation, and Sweat Fest cards are not entries in this array; they are the four standalone feature cards documented above, rendered ahead of the Quick Links divider.

### Advanced Highlights & Interactive Systems
- **Liquid Glass Language Switcher**: A premium `EN | ES` toggle shifts a liquid glass background indicator dynamically. The toggle manages parent class bindings (`.lang-active-en` / `.lang-active-es`) that swap visible translations in CSS instantly with zero layout shift, and stores preferences in `localStorage`.
- **Branded Story Highlights Covers**: Uses custom, high-fidelity AI-generated covers stored in `public/images/highlights/hl_*.png` (Free Classes, WGN Feature, YTT, Therapy, App). Outlet bubbles (Reader, ABC7) use the outlet's own mark instead: `hl_reader.png` (wordmark on Reader yellow) and `hl_abc7.png` (the transparent ABC7 circle-7 logo, which sits on the bubble's dark fill).
- **Bubble Sizing and Center Alignment**: 
  - To prevent sizing shifts and squeezing, bubble elements carry absolute sizes (`w-[66px] h-[66px] flex-shrink-0`).
  - The parent list `#highlights-bar` is aligned using `items-start` rather than centering. Since each bubble has identical sizing, **all bubble centers align perfectly horizontally**, regardless of whether their labels underneath span one or two lines.
  - Individual Highlight items apply tailored base scaling factors (`scale-[1.48]`, `scale-[1.38]`, etc.) to crop away any internal margins or outer borders embedded in the graphics, presenting a uniform visual appearance.
- **High-Momentum Direct Routing**: Clicking a Highlight Story bubble routes users directly to external links (e.g. Zeffy drives, REDCap surveys, or television subpages) in a new tab to maximize conversion. Multi-button hubs (Free Classes and App Download) scroll internally to the corresponding page section.
- **Tight Newsletter Spacing**: The embedded Zeffy iframe container `.newsletter-frame` is explicitly styled to `195px` tall to eliminate dead space at the bottom of the card and maintain a clean, compact appearance.
- **Animated Liquid Gradients**: The background is dynamically styled using the `.links-bg` class which rotates a multi-color gradient shifting over 12 seconds (`@keyframes links-gradient-shift`).
- **Floating Decorative Blobs**: Floating organic circles drift slowly in the background (`links-blob-1`, `2`, and `3`) using independent CSS `@keyframes` floats, giving a highly premium, alive feel.
- **Main Hero Promotion (Double Schedule Block)**: Highly prominent free class campaign section split between Pilsen studio (directing users to the schedule page/app) and Southside Social (directing users to Zeffy) to capitalize on immediate conversions.
- **App Download Center**: Clean, branded Google Play and Apple App Store CTA buttons embedded at the bottom using platform SVG logos.
- **Zeffy Newsletter Integration**: Seamlessly embeds the Zeffy sign-up form via a custom styled `iframe` to keep users on-site while gathering contacts.

---

## 🧘‍♀️ 4. The Reels-Style Video Portal (`src/pages/2025ytt.astro`)

The **2025 Yoga Teacher Training (YTT) Cohort page** is a visual showcase that celebrates LSP's certified yoga instructors. It implements a premium, high-fidelity experience optimized for mobile screens, matching the layout language of vertical video platforms (Instagram Reels / TikTok).

### Key Architectural Pillars of the YTT Portal
1. **Interactive Glass Search & Sticky Filters (`.ytt-filterwrap`)**:
   - The filter wrapper remains stuck to the top of the viewport (`position: sticky; top: 0.75rem`).
   - Uses `backdrop-filter: saturate(170%) blur(20px)` and high-contrast translucent borders (`border: 1px solid rgba(255, 255, 255, 0.8)`) to maintain legible content underneath.
   - Search bar input with custom vector search icon and responsive focus shadow (`box-shadow: inset 0 0 0 2px var(--lsp-gold)`).
   - Responsive pill slider: On small mobile screens, the category pills slide horizontally (`overflow-x: auto; scrollbar-width: none`) without clutter, and expand on larger desktop grids.
2. **Reels-Aspect Video Cards (`.ytt-grid` & `.ytt-card`)**:
   - A grid layout that scales seamlessly from 2 columns on mobile devices up to 5 columns on wide desktops.
   - The `.ytt-card` container uses a strict vertical aspect ratio (`aspect-ratio: 9 / 16`) with linear gradients overlaying high-quality thumbnails.
   - **Performance-tuned Loading Animation**: When filters are changed, the cards rise sequentially into view using index-staggered delays (`card.style.animationDelay = ...` mapped to `@keyframes yttRise` translating along the Y-axis).
   - On hover, cards scale outwards (`transform: scale(1.06)`) and expand a custom play overlay button (`.ytt-play`) with glowing shadow indicators.

```
+------------------------------------+
|  [Close]                  [NavUp]  |
|                                    |
|   +----------------------------+   |
|   |   YouTube Programmatic     |   |
|   |         Player             |   |
|   |      (Locked Frame)        |   |
|   |                            |   |
|   |  [Invisible Drag Overlay]  |   |
|   +----------------------------+   |
|                                    |
|   Kayla - Pigeon Pose     [NavDown]|
|   [Swipe up for next]              |
+------------------------------------+
```

3. **Reels-Style Swipe Navigation Lightbox Modal**:
   - Tapping any card opens a full-screen vertical swipe modal (`#ytt-modal`) displaying ~1 minute clips of instructors teaching a pose.
   - **Programmatic YouTube IFrame API**: Programme-controlled player wrapper (`initPlayer`) that handles automatic video playing, destroys old frames instantly, and guarantees that audio stops playing as soon as a user swipes away or closes the modal.
   - **Invisible Drag Overlay (`.ytt-drag-overlay`)**: Positioned directly over the video player frame to intercept mouse drags and touch gestures. This is a critical hack that prevents standard YouTube iframe frames from swallowing touch gestures.
   - **Vertical Swipe/Drag Gesture Track**:
     - Standardizes horizontal locks: Swiping upward loads the next instructor, swiping downward loads the previous instructor, and dragging moves the entire viewport track (`#ytt-modal-track`).
     - Includes a glowing vertical bounce swipe hint overlay (`.ytt-swipe-hint` with `@keyframes yttHintBounce` reading "Swipe for next") that instructs mobile users.
     - **Parent Scroll-Freeze Prevention**: When the modal is open, the page captures the viewport offset (`savedScrollY = window.scrollY`) and applies a locked scroll-freeze state (`body.ytt-modal-open` setting `position: fixed; width: 100%; overflow: hidden`) to prevent background layout shifting. On close, it restores coordinates.

---

## 📊 5. Instagram Stories "Wrapped" Component (`src/pages/wrapped.astro`)

The **2025 Wrapped** page presents a high-impact, story-style retrospective of the year's milestones. It replicates the interaction patterns of Instagram Stories, offering a highly native mobile experience even inside desktop web browsers.

### Key UX Design Features
1. **Mock Phone Viewport Frame**:
   - On mobile viewports, the stories occupy `100vw` and `100vh` for complete immersion.
   - On desktop displays, the player renders a centered mock iPhone enclosure (`w-full h-full lg:w-[375px] lg:h-[812px] lg:max-h-[90vh] lg:rounded-3xl lg:shadow-2xl`) floating over a blurred, scaled-up backdrop of the active slide (`#blurred-bg img` with `blur-3xl scale-110 opacity-50`).
2. **Visual Progress Indicators**:
   - A row of horizontal lines at the top of the container (`#progress-container`), one for each slide.
   - An active progress bar slowly fills over time (`SLIDE_DURATION = 5500` ms) using a CSS `transition-all duration-100` setting width percentages.
   - Fully loaded slides remain at `100%` width, and future slides sit at `0%` width, enabling instant progress scanning.
3. **Tap and Long-Press Gesture Controls**:
   - **Left/Right Tap Zones**: The left 1/3 of the viewport (`#tap-left`) triggers the previous slide, and the right 2/3 (`#tap-right`) triggers the next slide.
   - **Long-Press to Pause**: Holding down a tap zone (`HOLD_THRESHOLD = 200` ms) pauses slide playback and progress bars, and displays a semi-translucent overlay (`#paused-indicator`). Releasing the pointer resumes the experience.

```
       Tap Left (1/3)                Tap Right (2/3)
+-----------------------+---------------------------------------+
|  [Bar 1] [Bar 2] [Bar 3 (Active Progress)] [Bar 4] [Bar 5]    |
|                                                               |
|  <- Swipe/Tap Left                  Swipe/Tap Right ->        |
|  (Previous Slide)                    (Next Slide)             |
|                                                               |
|                        [Hold to Pause]                        |
|                                                               |
+---------------------------------------------------------------+
```

4. **Swipe-Down-to-Close Gesture**:
   - Dragging or swiping downwards anywhere inside the container triggers a native "Swipe to dismiss" action.
   - Using pointer-coordinates, dragging scales the card down (`1 - progress * 0.1`) and reduces opacity (`1 - progress * 0.5`).
   - Dragging past the threshold (`SWIPE_THRESHOLD = 100` px) triggers a slide-down animation (`translateY(100vh)`) and navigates the user back to their previous page, replicating mobile app behaviors.
   - *Note: This gesture is programmatically disabled on the final slide to prevent conflicts with the CTA buttons.*

---

## 🗓️ 6. Dynamic Scheduler & Location Spotlight System (`src/pages/schedule.astro` & `classes.astro`)

The class schedule page is the transactional powerhouse of the site, handling user registrations and booking workflows through MarianaTek integrations.

### Key Visual & Functional Standards
1. **Compact Policy Warning Strip**:
   - Renders a responsive 3-column alert row isolated at the very top of the page:
     - **Age Policy Card (`bg-red-50/70 border-red-200`)**: Standard circular badge (`12+`) enforcing safety registration limits.
     - **Lockout Policy Card (`bg-rose-50/70 border-vibrant-pink/30`)**: Strict notice that doors close exactly 5 minutes after class begins, linking directly to the full late policy (`/latepolicy`).
     - **Cancellation Policy Card (`bg-amber-50/70 border-accent-gold/40`)**: Explicit guidelines detailing email requirements and 30-day billing cycle parameters.
1b. **Pop Up Week 1 band (Oct 5 to 11, 2026)**: `PopUpWeekBand` sits between the policy strip and the "trouble viewing" link on `/schedule` (and above the widget on `/classes`), because that week's classes are booked on Zeffy per location, not in the MarianaTek widget. It auto-hides after Oct 11 (see Option I).
1c. **Studio transition toggle (Oct 2, 2026)**: LSP is in the process of being displaced (16th Street programming paused, recurring memberships cancelled at renewal). `showMarianaSchedule` in `src/data/transition.js` is the ONE switch. While `false`: `/schedule`, `/classes` and `/pricing` render `src/components/StudioTransitionSection.astro` (Option I cream card with the transition message from `studioTransition`, an ink donation card -> `${base}donate` with `donation_click` / provider `zeffy` / context `<page>_transition_donate`, then a "Pop-up classes" block (on `/schedule` and `/classes`, `popupView="full"`: the Pop Up week switcher (`PopUpWeekSwitcher`, every week's full schedule, one week at a time, see Option I) inside a cream panel, contexts `<page>_page` / `<page>_finishline_crosslink`, hidden after Oct 11; on `/pricing` the compact `PopUpWeekBand`) plus `FinishLineBand`, and always ends with the "More pop-ups are on the way. Follow @latinasweatproject" line; intro copy swaps to a past-safe line after the last pop-up end instant, at build time and in the browser via `data-transition-end`). Gated off while `false`: the MarianaTek widgets and "trouble viewing" links on those three pages, the standalone Pop Up band on `/schedule` + `/classes` (it lives inside the section instead), the `/schedule` cancel-membership policy card (strip goes 2-up) and LSP Studio app banner, the `/pricing` "Buy passes or memberships" hero CTA (the schedule CTA reads "See pop-up classes") all six price cards (every one was a MarianaTek product; replaced by the `studioTransition.pricingPaused` note) and cancellation policy box, and the Layout MarianaTek loader on those three routes (`MARIANA_ROUTES` via `define:vars`). `/account` and `/register` keep their widgets and loader. Setting it to `true` restores every original surface unchanged. Copy rules: no em dashes, never "free classes", "opening early 2027" only (reused site copy), no new address.
2. **MarianaTek Widget Top Spacing Compensation**:
   - The embedded MarianaTek schedule widget renders native top-padding inside iframe frames that can't be easily overwritten by utility classes.
   - **Architectural Solution**: Wrap the mounting `div` in the custom `.schedule-widget-tight` class, applying a negative margin `margin-top: -0.5rem` and stripping margin/padding child elements to force the widget closer to the troubleshooting menu.
3. **Bilateral Free Class Showcase System**:
   - Renders a visually stunning comparison layout highlighting LSP's community collaborations across two main locations:
     - **Location A (Pilsen LSP Studio)**: Highlights free day rotations, integrates mobile app store download buttons, and displays active class dates.
     - **Location B (Back of the Yards Southside Social)**: Displays the static weekly instructor schedules and provides clear exit CTAs pointing directly to the Zeffy ticketing page.

```
                 Current Real-Time Client Date: May 18, 2026
                                      |
       Pilsen Grid dates:             v             BOTY Grid dates:
+----------------------------+                 +----------------------------+
| [Fri 1] (Past -> Dimmed)   |                 | [Sat 9] (Past -> Dimmed)   |
| [Sat 9] (Past -> Dimmed)   |                 | [Sun 10] (Past -> Dimmed)  |
| [Sun 17] (Past -> Dimmed)  |                 | [Sat 16] (Past -> Dimmed)  |
|                            |                 |                            |
| [Mon 25] <--- ACTIVE NEXT  |                 | [Sat 23] <--- ACTIVE NEXT  |
|              (Glows Gold)  |                 |             (Glows Emerald)|
|                            |                 |                            |
| [Tue 2]  (Future -> Clean) |                 | [Sun 24] (Future -> Clean) |
+----------------------------+                 +----------------------------+
```

4. **Dynamic Real-Time "NEXT" Class Highlighting Script**:
   - Displays calendar dates in static HTML grids. To keep these dates from feeling stale, a client-side JavaScript engine executes instantly upon loading.
   - **The Highlight Logic**: 
     - Parses the current calendar date (`new Date()`) and normalizes it to a `YYYY-MM-DD` string.
     - Groups elements carrying `data-free-date` and `data-free-loc` attributes.
     - Sorts each group chronologically, compares strings against `todayStr`, and tags the *very first* event that is equal to or greater than the current date with the `data-free-next="true"` attribute.
     - **High-contrast CSS Styles**: Elements matching `data-free-next="true"` automatically display a styled `↓ NEXT` label badge and animate a glowing ambient pulse shadow (`@keyframes sched-pulse-gold` and `@keyframes sched-pulse-emerald`), instantly guiding the user to the next upcoming free class.

---

## 💬 7. Bilingual Collapsible Accordion System (`src/pages/faq.astro`)

The FAQ page handles core membership, cost, and logistics questions in a highly visual, fully translation-friendly bilingual layout.

### Layout & Sizing Standards
1. **Bilingual Side-by-Side Cards**:
   - The mission introduction displays a dual grid: "Hecha por Latinas" (English column) and "Para Nuestra Comunidad" (Spanish column).
   - Styled with soft background translucency (`bg-white/[0.04] backdrop-blur-sm`) and thin top-border linear highlights (`bg-gradient-to-r from-transparent via-accent-gold/pink to-transparent`) to establish immediate brand warmth.
2. **Smooth Height-Expanding Accordion (`.faq-item`)**:
   - Accordion answers utilize a strict `overflow: hidden; max-height: 0; transition: max-height 0.4s cubic-bezier(0.4, 0, 0.2, 1)` standard.
   - When a user toggles a question, the class `.open` is appended, expanding `max-height` smoothly to `600px` and rotating the vector chevron toggle icon (`.faq-chevron`).
   - The client-side script enforces a **Single-Open Rule**: Toggling any new FAQ immediately sweeps the list and closes all other open cards to keep scroll offsets compact. The first FAQ card is set to `.open` by default upon page initialization.
3. **Bilingual Inline Tab Switcher**:
   - Each FAQ item contains individual inline language switchers (`.lang-btn`).
   - Tapping "Español" dynamically hides the English div (`.lang-en`) and displays the Spanish div (`.lang-es`) by toggling the Tailwind `.hidden` utility class via client-side JS selectors. This allows multilingual users to read answers in their preferred language without forcing a heavy global page reload.

---

## 📈 8. Live Event Fundraising Dashboard (`src/pages/gala/live.astro` & `gala.astro`)

For fundraisers and gala events, LSP utilizes an immersive, high-contrast live visual theater designed to be displayed on stage projectors or primary event monitors.

### Aesthetic Elements & Layout
- **Strict Viewport Containment**: Renders using `lg:h-screen lg:overflow-hidden bg-off-black`, keeping all crucial components visible on the main stage screen without generating a vertical scrollbar.
- **Top 10% / Middle 80% / Bottom 10% Division**:
  - **Header (10% h)**: Sleek, narrow border container displaying the branding logo and the event title "Noche Inolvidable" in wide uppercase typography.
  - **Main Stage (80% h)**: Splits down the middle on desktop screens:
    - **Left Column**: Displays a reactive live Svelte thermometer widget (`Thermometer client:only="svelte"`) mapping fundraising progress, and a real-time leaderboard listing top donation names (`TopDonors`).
    - **Right Column**: Centers a large, glowing fundraising QR code (`galaqr.png`) encased inside a thick, multi-color pulsing neon shadow block (`animate-pulse blur-lg bg-gradient-to-r from-vibrant-pink via-accent-gold to-vibrant-pink`).
  - **Footer Ticker (10% h)**: Stays fixed at the bottom edge (`fixed bottom-0 left-0 right-0`), running a horizontal reactive donation marquee loop (`DonationTicker`) and generating slide-up overlay cards (`DonationPopup`) whenever a new Zeffy donation is completed.

```
+---------------------------------------------------------------+
|                      Header (Logo & Title)                    |
+-------------------------------+-------------------------------+
|                               |                               |
|        Left Column:           |         Right Column:         |
|                               |                               |
|     [Svelte progress          |     [Pulsing Glow QR Code]    |
|       thermometer]            |           "Scan Me"           |
|                               |                               |
|     [Live Donor Standings]    |      latinasweatproject.com   |
|                               |                               |
+-------------------------------+-------------------------------+
|                      Footer Donation Ticker                   |
+---------------------------------------------------------------+
```

- **GPU-Accelerated Floating Particles System**:
  - Creates a three-dimensional depth effect using two distinct particle keyframe sets:
    - **Gold Particles (`.particle-gold`)**: Move vertically from the bottom of the screen (`transform: translateY(100vh) scale(0)`) up to the top using a linear keyframe path (`@keyframes float-up`).
    - **Pink Particles (`.particle-pink`)**: Drift diagonally across the canvas using a secondary coordinate path (`@keyframes float-diagonal`).
  - **Performance Optimization**: Particles are isolated using `pointer-events-none z-0` and are programmatically hidden on narrow mobile devices (`hidden lg:block`) to prevent CPU bottlenecks on mobile viewports.
  - **Soft Ambient Pulsing**: Slow-moving radial gradients (`ambient-glow`) slowly pulse in scale and opacity in the background over 8 seconds (`@keyframes ambient-pulse`) to create a warm, alive backdrop without distracting from the text.

---

## 🥂 8B. Gala Sales Page & Signature "Black-Tie Luxe" System (`src/pages/gala.astro`)

The public `/gala` page is LSP's **signature fundraising event** page, so it carries a more elevated, cinematic treatment than any other page while staying inside the core palette (gold `#ffbd59`, mauve `#b5a18d`, off-black `#1E1E1E`). Since July 2026 it is a full sales page: tickets and sponsorships are LIVE on Zeffy (`galaTeaser.ticketsUrl`) and every CTA drives there with `data-conversion-event="gala_ticket_click"` plus a per-placement `data-conversion-context`.

### Section order (narrative)
**Hero (`#save-the-date`) → Impact band (`#impact`) → Evening with purpose (MCA venue) → Tickets (`#tickets`: evening timeline + tier cards + sponsorship strip) → Last year recap (light intermission, with 2025 sponsor gratitude marquee) → Closing invitation (`#gala-interest`, id kept for legacy anchors).** The impact band sits high so the fundraising case lands before the venue; the tickets section follows the venue so desire peaks before the ask. Animated gold ribbon dividers separate the major dark sections, and a sticky Get-Tickets bar follows the reader through the middle of the page.

### Evening timeline + tickets section (`#tickets`)
The signature move carried over from the printed two-pager: the evening, hour by hour, with tier access drawn to scale.
- **Data**: `galaEvening` in `src/data/galaTeaser.js` (stops carry `time`, `title`, `detail`, `at` = 0..1 position along the 6 PM → midnight track, `tiers`); `galaTickets` holds tier prices/close dates and the three sponsorship packages. **Prices and dates are printed on physical collateral too — change them only in `galaTeaser.js` and keep them matching the Zeffy form.**
- **Desktop (lg+)**: an absolute-positioned horizontal track (`.gala-tl-track`, a `gala-foil-rule` drawing in via scaleX), diamond stops (`.gala-tl-pop`, staggered via `--tl-delay`), stop copy alternating above/below the line, faint hour ticks, and a traveling glow (`.gala-tl-glow`, `@keyframes gala-tl-travel`, motion-safe). Below the track sit two **access bars at true scale**: solid-gold Benefactor (6 PM → 12 AM, full width) and outlined Supporter (`w-1/2`, exactly the 9 PM → midnight half, `origin-left` draw-in), plus an italic sponsor-tables note. The bars visually anchor the tier cards below, whose "From 6 PM"/"From 9 PM" chips echo them.
- **Mobile (< lg)**: a vertical gold rail with diamond stops, a tier chip per stop ("Benefactor tier" / "All ticket tiers"), and stacked access chips.
- All initial-hidden animation states are gated behind `.js` and keyed off the standard `.reveal`/`.is-visible` observer with a reduced-motion escape hatch — the same contract as the rest of the page.
- Tier cards + sponsorship strip reuse the `gala-detail-card` corner-bracket treatment; every "Get Tickets"/"Become a Sponsor" button opens the Zeffy form in a new tab.

### Shared luxe utilities (defined in `src/styles/global.css`, reusable site-wide)
- **Display serif**: `--font-display` (`Playfair Display`, loaded in `Layout.astro`) generates a Tailwind `font-display` utility. Used **only** for gala display headings, the hero title, the impact numbers, and the `GalaCountdown` numerals. Body copy stays Rubik.
- **`.gala-foil` / `.gala-foil-rule`**: a warm gold gradient clipped to text (foil) or used as a hairline divider (rule). A slow shimmer sweep (`@keyframes gala-shimmer`) runs only under `prefers-reduced-motion: no-preference`; otherwise the gold is static.
- **`.gala-ambient`**: slow scale/opacity glow (`@keyframes gala-ambient-pulse`) for backdrop blobs.
- **`.gala-sheen`**: a periodic light sweep across a solid element (used on the links card "Save the Date" bar). Content sits above the sweep via `z-[1]`.
- **`.reveal` / `.is-visible`**: scroll-reveal. A single `IntersectionObserver` in `Layout.astro` adds `.is-visible`. The hidden initial state is gated behind a `.js` class (set synchronously in `<head>`) so content is never stuck hidden without JS, and `prefers-reduced-motion: reduce` shows everything immediately. The hero uses a separate CSS-only `.hero-rise` staggered load-in (no JS dependency, so it never blocks the LCP heading).

### Impact data + `GalaImpactStats.astro`
- Data lives in `src/data/galaTeaser.js` as `galaImpact` (stat objects) and `galaImpactIntro` (eyebrow/heading/body). **Numbers are exact, from the community announcement, and must stay honest**: 7x check-in growth, ~28,000 class visits, 5,000+ free or discounted classes, ~500 neighbors served via 20 partnerships. Dollars-raised is intentionally NOT shown (we lead with reach, not how much we hold), and the timeframe/source citations are intentionally omitted to keep the band clean.
- `GalaImpactStats.astro` has two variants: `feature` (large serif gold 4-up grid with count-up, used on `/gala`) and `strip` (condensed gold pills, used in the homepage gala band).
- **Count-up contract**: final values are server-rendered and stay in place at rest; the count-up only resets to 0 and animates **as each stat scrolls into view** (so real figures show at rest, on no-JS, and if the observer never fires). Reduced-motion skips the animation entirely. Mirrors the `GalaCountdown` inline-script pattern.

### Ticket sales (live Zeffy form; interest list retired)
- Tickets and sponsorships are live at `galaTeaser.ticketsUrl` (Zeffy). Every "Get Tickets"/"Become a Sponsor" CTA (gala hero, tickets section, closing card, sticky bar, homepage band, events featured, links card) links out to it in a new tab with `data-conversion-event="gala_ticket_click"` tracking and a per-placement context. The old pre-sales interest list (`galaTeaser.interestFormUrl`, event `gala_interest_start`) is retired: the field stays in `galaTeaser.js` for reference but no live CTA points at it. Since September 2026 `statusLabel` reads "Full-evening tickets close September 15" (it was "Tickets and sponsorships are on sale now") and a companion `lateNightStatusLabel` reads "Late-night access on sale through September 25"; both are rendered on the links card and inside the deadline module. The hero "Get Tickets" button scrolls to `#tickets` so prices land before the hand-off to Zeffy.
- Photo frames use a subtle `ring-1 ring-inset ring-white/10` + `translateZ(0)` on the image clip layer so the rounded corners read clearly even where the bottom gradient is dark (fixes a "boxy bottom" perception) and stay clipped during the hover zoom.

### Reusable component touch-ups (backward compatible)
- `GalaPhotoFrame.astro` gained an optional `corners` boolean that draws gold corner brackets (default off; all existing usages unchanged).
- `GalaCountdown.astro` numerals use `font-display` and are `inline-block`; on each value change a soft WAAPI slide/fade "tick" plays (mainly the seconds). Motion-safe, variant API unchanged.

### Hero motion (gala page)
- **Floating gold particles**: a `pointer-events-none` layer of ~22 gold dots generated from a `heroParticles` frontmatter array, drifting up via `@keyframes gala-float-up`. A few larger "bokeh" motes (`.gala-particle--bokeh`) carry a wider soft halo for depth variation. Desktop only (`hidden lg:block`), invisible/static under reduced motion. A lighter `ambientParticles` field (~10 dots) repeats in the venue section and a denser `closingParticles` field (~16 dots) in the closing invitation so the page bookends visually.
- **Aurora backdrop** (`.gala-aurora`): a slow-drifting layered radial-gradient glow (gold + mauve, `@keyframes gala-aurora-drift`, ~18s) behind the hero grid; a softer `--soft` variant in the impact band for continuity. Motion-safe only.
- **Theater light sweep** (`.gala-theater-sweep`): a one-time diagonal highlight that crosses the hero on load (`@keyframes gala-sweep-once`, 1.6s, fires once). Motion-safe only.
- **Spotlight** (`.gala-spotlight`): a soft radial glow behind the framed hero photo that breathes via the existing `.gala-ambient` pulse.
- **Countdown panel glow** (`.gala-countdown-panel`): the countdown bar runs a subtle continuous border-glow loop (`@keyframes gala-panel-glow`, 4.5s) so it reads as the live focal point. The panel still uses `GalaCountdown variant="compact"`.
- **Gold ribbon dividers** (`.gala-ribbon`): shimmering `.gala-foil-rule` hairlines with a centered rotated diamond between major sections, giving a cohesive black-tie trim rhythm.
- **Hero photo parallax**: a `[data-gala-parallax]` wrapper around the hero `GalaPhotoFrame` (and its "Black tie" badge) gets a small rAF-throttled `translate3d` on scroll (clamped to 50px) for depth. Skipped entirely under reduced motion. The script is now **generalized**: it queries all `[data-gala-parallax]` elements, reads an optional per-element `data-gala-speed` (default `0.1`), and clamps drift proportionally — so subtle venue frames can carry a faint 0.04-speed layer.

### 2025 sponsor gratitude marquee (recap section)
Under the light-background recap section, a tasteful gratitude treatment rather than a sponsor pitch: a thin "With gratitude to our 2025 sponsors" caption followed by an infinite marquee (`.gala-marquee`, `@keyframes gala-marquee-left`, ~40s linear) of the 20 partner logos from `/public/images/galalogos/*.png` (excludes the recap photo and QR). Logos render **grayscale by default and gain color on hover** (`.gala-sponsor-logo`), pause on row hover, and the track is duplicated (two identical halves) for a seamless loop; the second half is `aria-hidden`. Under reduced motion the marquee falls back to a centered wrapping row. It closes with a subtle "Interested in 2026 sponsorship opportunities? See sponsorship packages →" text link to `#tickets` (`data-conversion-event="gala_ticket_click"`, context `gala_page_sponsor_tease`).

### Sticky Get-Tickets conversion bar
A slim `.gala-sticky-bar` fixed to the bottom of the viewport that fades/slides in (`translate-y-0 opacity-100` via the `.gala-sticky--visible` class) once the hero has scrolled away and hides again when the closing `#gala-interest` section reaches view (so it never doubles the final CTA). Contains the gala short title + short date/time and a compact "Get Tickets" button to the Zeffy form (`context gala_page_sticky`). It is session-dismissible via a close button and is `aria-hidden` until shown. Driven by two `IntersectionObserver`s (hero + closing sections).

### `GalaTicketDeadline` contract (September 2026)
`src/components/GalaTicketDeadline.astro` is the site's single gala conversion unit: every surface that asks for a ticket asks through it, so the countdown, the phase logic, and the copy can never drift between pages.

- **Props.** `context: string` (required; becomes the `data-conversion-context` on the primary CTA and seeds the derived contexts below), `bilingual?: boolean` (default false, EN only; when true it renders `.lang-en` / `.lang-es hidden` span pairs against the links page's `.lang-active-es` switch), `variant?: "banner" | "inline"` (default `banner`). **Banner** is the standalone card (rounded-3xl, `border-accent-gold/45`, `bg-off-black`, a `gala-foil-rule` hairline on the top edge, `.gala-lattice` at 0.07, one gold and one mauve `.gala-ambient` blob, container-query two-column layout that adds a `GalaPhotoFrame` of the facade at >= 64rem) used on `/schedule` and `/gala`. **Inline** is the module alone with a top hairline and no card chrome, dropped inside an existing dark gala section; it must stay clean at 320px wide, which is why the countdown is three tiles.
- **Phases and boundaries** come from `galaTicketDeadline` in `src/data/galaTeaser.js`: **full** before `closesAtISO` (`2026-09-16T00:00:00-05:00`, i.e. the end of Tuesday, September 15), **late** between that and `eventEndsAtISO` (`2026-09-26T00:00:00-05:00`, the exclusive end of gala day), **past** after it. All three blocks are always server-rendered with `data-phase="full|late|past"` and the inactive ones carry `hidden`; the server picks a fallback from `Date.now()` and the inline script decides for real on load and every 30 seconds. In `past` the whole root is hidden.
  - **full** shows the module: a small uppercase lede ("Full-evening seats close"), a large `font-display gala-foil` `data-gala-days-left` line, the quiet `closesDateLabel · closesTimeLabel` line, a `GalaCountdown` in days/hours/minutes, the gold CTA "Reserve the Full Evening · ${fullNightPrice}", the "choose Benefactor at checkout" hint, and the quiet late-night text link.
  - **late** swaps in "The full evening has closed. The night is still open." with a gold "Get Late-Night Access · ${lateNightPrice}" CTA and the `galaTeaser.lateNightStatusLabel` note (the inline variant compresses this to one line plus the CTA).
  - **past** hides everything and lets the site-wide CTA fallback take over.
- **Site-wide data hooks** (the script queries the whole document, not just the component, and runs once per page behind a window guard). Spanish is detected per element: `data-lang="es"`, a `.lang-es` class, or a `.lang-es` ancestor.
  - `[data-gala-days-left]`: "{n} days left" / "1 day left" / "Closes tonight"; late "Late-night access open"; past empty. ES: "Quedan {n} días" / "Queda 1 día" / "Cierra esta noche" / "Acceso nocturno disponible".
  - `[data-gala-closes-in]`: the sentence-fragment form for inline use in a pill, "closes in {n} days" / "closes in 1 day" / "closes tonight"; late "late-night access on sale"; past empty, with the matching ES strings.
  - `[data-gala-phase-only="full|late|past"]`: hidden unless the current phase matches. Available for one-off phase copy; no page uses it yet.
  - `[data-gala-full-night-cta]`: untouched in **full**; in **late** the href stays the Zeffy form (target, rel, and conversion attrs intact) and the label becomes "Get Late-Night Access · ${lateNightPrice}" / "Acceso nocturno · ${lateNightPrice}"; in **past** the href falls back to `/gala#tickets`, `target` and `data-conversion-event` are removed, and the label becomes "View Gala Details" / "Ver detalles de la gala". Relabeling always goes through the `[data-gala-cta-label]` span inside the link (then a bilingual pair inside it, then the link's first span), so arrow icons are never clobbered. Wrap the label text in that span on any new CTA.
- **Days-left formula** (use it verbatim on every server-rendered fallback so nothing reflows when the script runs): `hoursLeft = (closesAt - now) / 3.6e6`, then `days = Math.floor(hoursLeft / 24)`. A result of 0 renders "Closes tonight", never "0 days left". The homepage hero pill, the carousel chip, and the links chip each compute their fallback this way.
- **`GalaCountdown` `units` prop**: `units?: Array<"days"|"hours"|"minutes"|"seconds">` (default all four). The deadline module passes `["days","hours","minutes"]`, since dropping the seconds reads as a calm deadline rather than a ticking bomb. Column counts are written as literal `grid-cols-2/3/4` classes so Tailwind's scanner builds them.
- **Copy rules (binding for any future deadline surface).** One ask per surface: wherever the module lands, nothing else in that section repeats the ticket CTA (the homepage spotlight, the events featured section, and the links gala card each gave up their own Get Tickets button and kept only a ghost "Explore the Gala" link and a sponsorship text link). No `animate-ping` dots, no red, no caps-lock urgency: urgency reads through a static rotated gold diamond, the foil days-left line, and the countdown. The deadline date is stated **once** per surface. The $225 late-night option is offered as a quiet white/70 text link under the primary CTA, never as a competing button, so the full evening stays the ask.
- **Conversion contexts in use**: `home_gala_spotlight`, `events_featured_gala`, `links_gala_card`, `schedule`, `gala_page_deadline`. The component derives `{context}_late_night` for the quiet alternative link and `{context}_late` for the late-phase CTA, so each placement reports all three. The sponsorship teases keep their own contexts: `home_gala_sponsor_tease` and `events_gala_sponsor_tease`.

### Cross-site touchpoints (kept consistent)
The gala presence is elevated the same way everywhere, and since the September 2026 refresh each of these surfaces makes exactly **one** ask, through the shared deadline module: the **homepage** leads with the gala spotlight directly under the hero (foil serif title, corner-framed atrium photo on the left, a `galaEvening` timeline strip, the inline `GalaTicketDeadline`, a ghost "Explore the Gala" link, a sponsorship text link, and the `GalaImpactStats` strip), and its events-carousel card leads with a "Black tie" badge plus a gold `data-gala-days-left` chip; **`events.astro`** opens on the featured gala section (foil title, corner-framed photo, `galaEvening` chip row, inline module); **`schedule.astro`** carries the banner variant above the policy strip; and **`links.astro`** leads with the gala card (bilingual foil title, corner-framed photo, price spotlight, inline bilingual module, `statusLabel` sign-off; EN/ES spans and `links-slide-up` preserved).

---

## 🤝 9. Svelte Portals & Policy Notice Frameworks (`shifts.astro`, `subs.astro`, `discountmembership.astro`, `elections.astro`)

For public community portals that handle volunteer shifts, teacher sub-requests, sliding scale packages, and board elections, LSP employs a hybrid architecture: fast Astro layout frames wrapping reactive, client-mounted Svelte engines.

### Policy Notice Standards
To establish immediate community boundaries, reduce administrative friction, and handle known browser bugs, all interactive portals must mount warning grids using these three standardized card styles:

```
+-----------------------------------------------------------------+
|  [Known iOS Safari Warning] - bg-red-50 border-red-200          |
|  - Advises users of viewport issues, requests desktop switch   |
+-----------------------------------------------------------------+
|  [Children Safety Policy] - bg-amber-50 border-amber-200        |
|  - Warns volunteers not to bring kids to shifts for safety     |
+-----------------------------------------------------------------+
|  [Process/Checklist Rules] - bg-blue-50 border-blue-200          |
|  - Outlines consecutive hour tracking and lead check-in rules   |
+-----------------------------------------------------------------+
```

1. **Option A: Known iOS Safari Warning (`bg-red-50 border-red-200 text-red-800`)**:
   - Enforces a critical warning to prevent mobile layout errors on iPhone devices, prompting users to switch to "Desktop View" or use a computer.
2. **Option B: Children Safety Notice (`bg-amber-50 border-amber-200 text-amber-800`)**:
   - Important mutual-aid safety card advising volunteers that bringing children to shifts is strictly prohibited for focus and liability reasons.
3. **Option C: Process / Checklist Rules (`bg-blue-50 border-blue-200 text-blue-800`)**:
   - Helpful guide detailing consecutive hours, checkout requirements, and maximum daily hour limits before Svelte forms initialize.
4. **Candidate Speeches & Modals Grid (`elections.astro`)**:
   - Features standard congratulatory banners coupled with embedded YouTube recordings of candidate speeches.
   - Loops candidate data arrays to render the custom `<CandidateCard />` grid, displaying detailed bios, images, and card story modals.

---

## 🔒 10. Admin Dashboard Blueprint & Security Guidelines

LSP now has two categories of administrative surfaces:

1. **Legacy lightweight admin utilities** for narrow internal workflows such as volunteer audits, gala ticket checks, and one-off operational tools.
2. **The Marketing Management Suite** at `/admin/marketing`, a full Supabase-backed collaborative workspace for the Brand & Visibility team.

Future internal tools should choose the architecture that matches their risk profile. Anything that stores team accounts, project data, assignment history, approvals, or campaign delivery information must follow the Supabase-backed marketing dashboard pattern rather than the older client-side password gate.

### Legacy Astro-Svelte Admin Utility Pattern
Older admin pages live under `/src/pages/admin/` or as `*admin.astro` pages. They mount Svelte in client-only mode and may include a lightweight session-storage gate for low-risk operational screens.

```astro
<Layout title="Volunteer Hour Audit | The Latina Sweat Project" hideFooter={true}>
  <main class="min-h-screen bg-slate-50">
    <VolunteerHourAuditApp client:only="svelte" />
  </main>
</Layout>
```

Legacy requirements:
- Use `hideFooter={true}` to preserve a focused tool layout.
- Keep admin tools compact and task-first; avoid landing-page composition.
- Include the known iOS warning banner only when the workflow has mobile/Safari limitations.
- Do not copy the client-side password pattern into data-sensitive systems. It hides UI but does not protect data.

### Marketing Management Suite (`/admin/marketing`)
The marketing dashboard is the internal operating system for LSP's Brand & Visibility work. It is intentionally built inside the existing Astro + Svelte + Tailwind site, not as a separate Next.js app, so it remains compatible with static hosting while using Supabase Auth, RLS, and Edge Functions for real data security.

Primary routes:
- `/admin/marketing` mounts `src/components/admin/marketing/DashboardApp.svelte`.
- `/admin/marketing/login` mounts `MarketingLoginApp.svelte`.
- `/admin/marketing/forgot-password` mounts `MarketingForgotPasswordApp.svelte`.
- `/admin/marketing/reset-password` mounts `MarketingResetPasswordApp.svelte`.

```astro
---
import Layout from "../../../layouts/Layout.astro";
import DashboardApp from "../../../components/admin/marketing/DashboardApp.svelte";
---

<Layout title="Marketing Dashboard | The Latina Sweat Project" hideFooter={true}>
  <DashboardApp client:only="svelte" />
</Layout>
```

### Authentication Model
The dashboard uses the browser Supabase client from `src/lib/supabaseClient.js` with public environment variables only:

```txt
PUBLIC_SUPABASE_URL
PUBLIC_SUPABASE_PUBLISHABLE_KEY
```

Rules:
- Never expose the service role key to Astro, Svelte, or any `PUBLIC_*` variable.
- The dashboard shell may be downloadable because the site is statically hosted, but project data remains protected by Supabase Auth and RLS.
- Login uses `supabase.auth.signInWithPassword()`.
- Password reset uses `supabase.auth.resetPasswordForEmail()` and redirects to the branded reset page.
- Invites are created through the `marketing-users` Edge Function and redirect users to the branded password setup/reset flow.
- Supabase default email templates remain in place unless custom SMTP, Supabase Pro template editing, or a dedicated Send Email hook is configured. Do not add a half-configured Send Email hook, because that can interrupt auth email delivery.

Local and live origin contract:
- Use `npm run dev:local` for dashboard QA so Astro serves one clean local app at `http://localhost:4321/`.
- Do not run `astro preview` and `astro dev` on the same port. A split IPv4/IPv6 `4321` setup can make the HTML load from one process while Vite/Svelte module imports hit another process, leaving `/admin/marketing` blank.
- Keep the Astro `site` and canonical URL pointed at `https://latinasweatproject.com`; those are SEO/sitemap settings and should not be used as client-side auth redirect origins.
- Keep auth redirects origin-aware in code. Browser password resets should use `window.location.origin`; Edge Function invites should derive the reset link from the request `Origin` and fall back to `https://latinasweatproject.com`.
- Supabase Auth URL Configuration should use `https://latinasweatproject.com` as the Site URL.
- Supabase Auth Redirect URLs must include both environments used by the dashboard:
  - `https://latinasweatproject.com/admin/marketing/reset-password`
  - `http://localhost:4321/admin/marketing/reset-password`
- If QA intentionally uses another local port, add the matching reset URL to Supabase Redirect URLs or restart the dev server on `localhost:4321`.

### Data Model and Security Contract
The marketing dashboard uses Supabase tables and migrations under `docs/supabase/` and `supabase/migrations/`.

Core tables:
- `profiles`: `id`, `full_name`, `email`, `role`, timestamps.
- `projects`: title, priority, status, deadline, publish date, links, assignments, approval state, channel tags, intake metadata, timestamps.
- `project_comments`: collaborative timeline entries for comments, assignment changes, completion events, and status changes.

Security model:
- Authenticated users can read, insert, and update normal project fields.
- Only admins can delete projects.
- Only admins can change `copy_approved`, priority, admin-only review states, and move projects into final publishing/archived states.
- Members can assign teammates to request help.
- Members cannot remove another user's assignment; an assignment is removed only when an admin unassigns the person or the assigned person marks their own work complete.
- Members can move projects through collaborative production states and to `Stuck`; admins can move projects through all statuses.
- Database triggers log assignment, completion, priority-protected, and status-change activity where possible so the timeline stays trustworthy even if multiple clients are open.

Current project statuses:
```txt
Ready for Production
In Production
Ready for Copy
Ready for Review
Stuck
Ready to Publish
Published
Archived
```

### Dashboard Navigation and Layout
`DashboardApp.svelte` owns the authenticated shell, route-hash state, project loading, team-member loading, sidebar state, sign-out, and shared refresh keys.

Navigation:
- **Workspace**: personal assigned work.
- **Kanban**: status-based collaboration board.
- **Project Calendar**: active work calendar for deadlines and in-progress tracking.
- **Publishing Calendar**: posted and planned campaign calendar.
- **Admin Overview**: rendered only for `profiles.role = 'admin'`.

Layout standards:
- The left sidebar is dark, sticky, collapsible, and optimized for repeated internal use.
- The sign-out control stays anchored at the bottom of the open sidebar viewport rather than stretching with page content.
- Use lucide Svelte icons for sidebar items, action buttons, toggles, and table controls.
- Use custom Tailwind/Svelte UI only. Do not add React or shadcn/ui to this Astro app.
- Prefer slide-over drawers for project detail and edit flows. Avoid inconsistent centered modals unless the task is tiny and isolated.
- Drawers should share the same behavior: dark header, accessible close affordance, smooth slide transition, sticky footer when actions need to remain visible, backdrop click to close, and safe cleanup after animation.

### Workspace View
`Workspace.svelte` is the signed-in user's personal dashboard. It queries active reviewed projects where the user's email appears in `assigned_to`.

Workspace sections:
- **Urgent Tasks**: `P0` projects or projects due within the next 7 days.
- **My Pipeline**: all other active assigned projects.

Card requirements:
- Show title, status badge, priority, deadline/publish date, and channel context.
- Use conditional priority color formatting: `P0` urgent red, `P1` amber, `P2` teal, unset neutral.
- The detail action opens the shared project drawer/timeline experience instead of navigating away.
- When a user marks their own assignment complete, the project leaves their pipeline and logs that completion to the timeline.

### Kanban Collaboration Board
The Kanban board is the main shared production surface.

Column behavior:
- Columns must be equal-height and independently vertically scrollable.
- The board must horizontally scroll/snap. Desktop should show roughly four wide columns at a time; mobile should show one column at a time with swipe affordances plus left/right buttons.
- Arrow keys should support vertical column movement when focused.
- Large columns must not stretch the whole page.

Card behavior:
- Cards use priority color accents and compact metadata.
- Cards open `ProjectDetailDrawer.svelte`.
- Assignments update immediately in local state and Supabase so the drawer does not require a page refresh.
- Anyone can assign someone for help; only admins can unassign others.
- Assigned users can mark their own assignment complete.
- Moving a card between columns logs a timeline entry: `Moved this project from {old_status} to {new_status}.`

Status movement rules:
- Members may move projects among `Ready for Production`, `In Production`, `Ready for Copy`, `Ready for Review`, and `Stuck`.
- Admins may move projects among all statuses.
- When moving a project into `Ready to Publish`, an admin must set a `publish_date`.
- The publish-date scheduler should show a preview of the publishing calendar so admins can avoid crowding campaigns.

### Project Detail Drawer and Timeline
`ProjectDetailDrawer.svelte` is the canonical interaction surface for project details across Kanban, calendars, and admin views.

It must include:
- Status and priority badges.
- Assignment picker with searchable team accounts.
- Status mover honoring member/admin rules.
- Admin-only priority controls.
- Link blocks for details, files, and deliverables.
- Channel tags.
- Copy approval state.
- `ProjectTimeline.svelte` for comments and system activity.

Timeline rules:
- Comments are attributed to the submitter's profile name when available, falling back to email.
- Assignment, completion, and column/status changes should appear as activity entries.
- The timeline is collaboration-first; it replaces the old "Edit Notes" mental model for live chatter.
- `edit_notes` can still store project brief/context, but not threaded collaboration.

### Project Calendar
`CalendarView.svelte` is for deadlines and active work tracking.

Rules:
- Query reviewed active projects.
- Place each project on `publish_date` when present; otherwise place it on `deadline`.
- Color-code events by `channel_tags`: pink/purple for IG/TikTok, blue for LinkedIn, gray for Website, with sensible neutrals for other channels.
- Clicking an event opens the shared slide-over detail drawer.
- This calendar is not the final publishing schedule; it is the operational view of work in motion.

### Publishing Calendar
`PublishingCalendarView.svelte` is the campaign delivery calendar.

Rules:
- Focus on projects in `Ready to Publish` and `Published`.
- Show planned future posts and delivered/past campaigns by `publish_date`.
- Clicking an event opens the same drawer/timeline pattern.
- Admins can change status from the drawer according to the full admin status list.
- Scheduling from Kanban should use the same drawer-style interaction pattern and show surrounding planned/published campaigns.

### Admin Overview
`AdminOverview.svelte` is admin-only. If a member manipulates client state to render it, show an Unauthorized message and do not fetch admin data.

Admin sections:
- **Team Accounts**: list auth users/profiles, invite new users, edit `full_name`, and change role between `admin` and `member`.
- **Google Forms Intake Queue**: list unreviewed `source = 'google_form'` projects, show `intake_payload`, assign teammates, set priority/status, add notes, and approve into the pipeline by setting `intake_reviewed = true`.
- **Master Project Table**: condensed, scrollable, paginated table with search, filters, sortable columns, copy approval, delete confirmation, export, and project slide-over detail/edit.
- **Manual Project Creation**: admin drawer, not a mismatched centered modal, for adding `source = 'manual'` and `intake_reviewed = true` projects.

Admin table standards:
- Default table columns should stay condensed: title, status, priority, date, assigned, copy approval, and actions.
- Search must cover title, assignee, status, priority, channel, notes, URLs, source, and intake contact fields.
- Reset filters must reset search, filters, sort field, sort direction, and page.
- Row counts should support 25, 50, 100, and 200 rows per page.
- Full details belong in the slide-over, with an edit state toggled by a pencil icon.
- Channels must be picked from the established channel list: IG, TikTok, LinkedIn, Website, Newsletter, Email, Blog, YouTube, Podcast, Press, Event, Partner, Paid Ads, SMS.

### Google Forms Intake Automation
The public `/intake` URL can continue sending users to the existing Google Form, while form responses populate Supabase through a webhook.

```mermaid
graph LR
    PublicURL["/intake"] --> GoogleForm["Google Form"]
    GoogleForm --> AppsScript["Google Apps Script onFormSubmit"]
    AppsScript --> EdgeFunction["/functions/v1/marketing-intake"]
    EdgeFunction --> Project["projects row: source=google_form, intake_reviewed=false"]
    Project --> AdminQueue["Admin Intake Queue"]
    AdminQueue --> Pipeline["Reviewed Kanban/Workspace/Calendars"]
```

Mapping standards:
- Event/initiative name becomes `projects.title`.
- Target live date becomes `publish_date` and initial deadline.
- Urgency maps to priority: 5 => `P0`, 3-4 => `P1`, 1-2 => `P2`.
- Uploaded assets and working links should be stored in URL fields when useful and preserved in `intake_payload`.
- Instagram/LinkedIn handles become useful `channel_tags` and/or context notes.
- Deduplicate by `intake_response_id`.

### Edge Functions
Current Supabase Edge Functions:
- `marketing-intake`: receives Google Forms webhook payloads and upserts intake projects.
- `marketing-users`: admin-only user management wrapper for listing users, inviting users, and updating profile/role data.
- `project-brief-doc`: server-side port of the legacy Project Brief Apps Script. Given a `project_id`, copies the "Project Brief (Template)" Google Doc into the team Drive folder (Shared Drive), names it `YYYY-MM-DD_<Title>`, and writes the link onto `projects.details_url`. Idempotent (skips when `details_url` is set unless `force:true`). Authenticates to Google with a service account (`GOOGLE_SERVICE_ACCOUNT_JSON`, `BRIEF_DOC_TEMPLATE_ID`, `BRIEF_DOC_FOLDER_ID` secrets); callers present either the `x-brief-doc-secret` header, the service role key, or an admin/superuser user JWT.

### Project Brief Doc Automation
When a project is created (manual create or Google Form intake), an `AFTER INSERT` trigger on `public.projects` (`app_private.enqueue_brief_doc`) calls the `project-brief-doc` function via `pg_net` so a brief Doc is auto-created, mirroring the old Sheets `onEdit` automation. There is also a **Generate brief doc** button in `ProjectDetailDrawer.svelte` for on-demand/fallback creation, available to any marketing-module member (the edge function authorizes the secret header, a service-role token, or a signed-in admin/superuser **or marketing-module member** JWT). Plumbing lives in `app_private.settings` (`brief_doc_function_url`, `brief_doc_secret`); the trigger stays dormant until the URL is set. `projects.brief_doc_status` tracks state (`pending`/`created`/`error`). Bulk imports opt out with `set local lsp.skip_brief_automation = 'on';`. Full provisioning steps (Shared Drive, service account, secrets, deploy order) are in `docs/supabase/project-brief-doc-setup.md`. Migration: `20260622000100_project_brief_doc_automation.sql`.

**Brief lifecycle UX.** A `BEFORE INSERT` trigger (`app_private.mark_brief_doc_pending`) marks auto-brief-eligible rows `brief_doc_status='pending'` so the UI is accurate; the `AFTER INSERT` enqueue fires only for `pending` rows. The project drawer's **Project brief** section renders three states off `details_url` + `brief_doc_status`: a clickable **Open brief doc** link when set; a **Generating brief doc…** state (with a short client-side poll, and a "Check now") while `pending`; otherwise **Generate brief doc** (or **Retry** after `error`). This is why the brief link appears without a manual refresh. The generated link lives in `details_url` (shown as "Open brief doc" and under External links → Details), NOT `deliverables_url` (which stays for separately-supplied deliverable assets). Migration: `20260622010000_brief_doc_pending_status.sql`. `brief_doc_status` is included in the project select columns in `DashboardApp.svelte`, `ProjectDetailDrawer.svelte`, and `ProjectCreateDrawer.svelte`.

**Member project creation.** Creating projects is not admin-only. The projects RLS INSERT policy is gated on `has_module('marketing')`, so any marketing-module member can create. The shared `ProjectCreateDrawer.svelte` (a member-safe create drawer: `copy_approved` stays false, `source='manual'`, `intake_reviewed=true`) is opened from a **New project** button on the **Kanban** board header and the **Workspace** header (wired in `DashboardApp.svelte`, which also passes `onCreateProject` into `Workspace.svelte`). New projects get their brief Doc via the same auto trigger. The Admin Overview keeps its own fuller admin create drawer (with admin-only fields like `copy_approved`/intake state).

Edge Function rules:
- Keep CORS explicit.
- Validate admin context by checking the caller's Supabase Auth token and `profiles.role`.
- Use the service role key only inside Edge Functions.
- Keep redirect URLs pointed at `/admin/marketing/reset-password` for invites and password setup.
- Return clear JSON error messages so Svelte can show accessible inline states.

### Deployment and QA Requirements
Before shipping dashboard changes:
- Run `npm run build`.
- Verify logged-out `/admin/marketing` redirects to `/admin/marketing/login`.
- Verify member nav hides Admin Overview.
- Verify admin nav shows Admin Overview.
- Test assignment add/remove/complete behavior without refreshing.
- Test member and admin status movement rules.
- Confirm status changes, assignments, completions, and comments appear in timeline.
- Confirm Project Calendar and Publishing Calendar open the same drawer style.
- Confirm Admin search, filters, sort, pagination, export, intake approval, copy approval, manual project creation, and delete confirmation.
- Confirm mobile sidebar, Kanban snapping, and drawer transitions do not overlap text or controls.
- Never commit `.env`, service-role secrets, Supabase CLI cache files, or disposable E2E data exports.

### Unified Admin Platform (June 2026 consolidation)
The marketing dashboard shell is now the org-wide dashboard. `/admin` and `/admin/marketing` mount the same `DashboardApp.svelte`; auth routes stay under `/admin/marketing/*` because they are registered in Supabase Auth redirect URLs.

**Module permissions.** `public.profile_modules` holds per-profile grants (`marketing`, `board_projects`, `volunteers`, `subs`, `events`, `elections`, `gala`, `users`). `app_private.has_module(text)` gates every new table's RLS; admins (`profiles.role = 'admin'`) implicitly pass. Grants are managed in Admin Overview → Team Accounts (Access column) and at invite time; writes to `profile_modules` are admin-only by policy, so members cannot self-grant. Client nav gating lives in `src/lib/dashboard/modules.js` + `permissions.js` and is UX only; RLS is the enforcement.

**Module surfaces** (sidebar sections: Marketing · Planning · Operations · Admin):
- Board Projects (`board_projects`, `board_project_tasks`, `board_project_comments`): general statuses Planning / In Progress / Blocked / Done, task checklists with assignees and due dates, comments via the shared `ProjectTimeline` (it takes a `table` prop). Components in `src/components/admin/board/`.
- Project Calendar (`#calendar`) is the unified view: marketing deadlines/publish dates plus board due dates (gold left border + Board badge). `src/components/admin/dashboard/UnifiedCalendarView.svelte`.
- Events (`public.events`): DB-driven public events. Published rows render on `/events` via the `EventsList.svelte` island with no deploy; the three hand-designed featured sections stay in `events.astro` and their slugs are excluded from the island. `/events/[slug]` static pages remain for evergreen events only.
- Volunteers (`shift_templates`, `volunteer_shifts`, `shift_registrations`): recurring shifts are materialized ~70 days ahead by `app_private.generate_shift_instances` (monthly pg_cron + `generate_volunteer_shifts` RPC from the dashboard). `kind = 'opportunity'` rows are one-off volunteer opportunities with variable capacity, shown on `/shifts`. Public flows are RPC-only: `register_for_shift` (row-locked capacity check), `cancel_shift_registration`, `set_shift_check_in` (kiosk `?code=` from `app_private.settings`, revealed via `get_volunteer_check_in_code`), `get_month_availability`. Anon never reads registrant emails/phones; public views are `shifts_public` and `shift_registrations_public` (name/role only).
- Subs (`sub_requests`, `sub_volunteers`): public surface is `sub_requests_public` (requester email hidden) plus `create_sub_request` / `volunteer_for_sub` RPCs.
- Elections (`elections`, `election_votes`): ballots are never anon-readable; public RPCs are `get_voting_status`, `has_voted`, `cast_vote`. Email dedup is honor-system (legacy parity); the documented upgrade path is Supabase Auth email OTP with a `voter_id` column.
- Gala (`gala_guests`, `gala_donations`): staff tools require the `gala` module; the public thermometer polls `gala_donations_public` (no Realtime).
- Instructor Portal (`instructor_portal`, Nov 27, 2026): `/admin#instructor-portal`, where staff edit the instructor portal's weekly note, Coming up dates and FAQ answers. No table is readable by this module: it goes through two RPCs (`instructor_portal_admin_get`, `instructor_portal_admin_save`) that check `has_module('instructor_portal')` inside Postgres. Holding the module means reading the whole portal without its passcode, so grant it only to the people who run the portal. Look, behaviour and rules: "Instructor portal" section below, "Staff editor". Adding a module key touches four places, keep them in step: the `profile_modules_module_check` constraint (a new migration), `MODULES` in `src/lib/dashboard/modules.js`, `navItems` in `DashboardApp.svelte`, and `MODULE_KEYS` in `supabase/functions/marketing-users/index.ts` (User Access saves grants through that function, which drops any key it does not list, so it must be redeployed).

**Firebase decommission.** The four Firestore projects (volunteerapp-74ebe, substracker-c0a34, lspelections, galathermometerapp) are replaced by the tables above. Data migration scripts live in `scripts/migration/` (export.mjs / import.mjs / verify.mjs, idempotent; see its README for the cutover freeze runbook). After 1 to 2 weeks of verified parallel running: set Firestore rules to deny-all, then delete the projects and remove `firebase` deps, `functions/`, `firebase.json`, `.firebaserc`, and the `src/lib/*Firebase.js` clients. Legacy admin pages (`/volunteeradmin`, `/subsadmin`, `/electionadmin`) stay live until their dashboard replacement is verified, then become redirect stubs to `/admin#volunteers` etc.

**Ops.** `.github/workflows/supabase-keepalive.yml` pings PostgREST twice weekly so the free-tier project never pauses. The `marketing-users` edge function also accepts `modules: []` on invite.

---

## 📝 11. Google-Backed Custom Feedback Form (`src/pages/feedback.astro`)

The `/feedback` page is a custom LSP-branded student feedback form that submits into the existing Google Forms backend while keeping the visitor on the Latina Sweat Project website. It should feel like a native LSP page, not an embedded Google form.

### Visual Structure
- **Header Frame**: Uses the standard `<Layout />` and `<Header />` stack so global SEO, navigation, analytics, and footer behavior remain consistent.
- **Dark Intro Band**: Opens with `bg-off-black`, a small uppercase `text-accent-gold` eyebrow, and a large Rubik hero headline. This follows the dark/light contrast cadence from the broader site while keeping the page focused and operational.
- **Warm Sand Form Section**: The main body uses `#f5ede3` as the page background with a white form panel, restrained `8px` radii, subtle sand borders, and high-legibility Rubik form controls.
- **Support Sidebar**: A sticky dark sidebar explains what kind of feedback is most useful. It uses accent-gold left borders rather than large decorative graphics so the page remains compact and task-oriented.

### Google Forms Backend Contract
The form posts directly to the published Google Forms `formResponse` endpoint through a hidden iframe target. This avoids navigating the user away from the website after submission.

```txt
POST https://docs.google.com/forms/u/0/d/e/1FAIpQLSeaDvWmhbB8zurAcAHfgPIy5Q2BZwEAjfokmvSqWFoAAkvWgQ/formResponse

Day of class: entry.76550844
Time hour: entry.597003498_hour
Time minute: entry.597003498_minute
Studio location: entry.1359628243
Instructor's name: entry.1307649976
Suggestions / constructive feedback: entry.1108185089
Community team contact preference: entry.1074384446
Contact information: entry.1082735490
```

### Interaction Rules
1. The visible time control is a native `<input type="time">`; client-side JavaScript splits it into Google Forms' required hour and minute hidden fields.
2. Contact information becomes required only when the visitor selects "Yes" or "Maybe" for community team follow-up.
3. Submission status is announced through an `aria-live` status box and the submit button is disabled while the hidden iframe post is in flight.
4. Do not submit dummy data to the live Google Form during QA. Validate the payload locally by reading form controls or by intercepting submit before network transmission.
5. If the Google Form is edited, re-inspect the live form and update both the action URL and every `entry.*` field name in `src/pages/feedback.astro` and this handbook.

### Navigation Exposure
- **Desktop Header**: `/feedback` appears as the topmost highlighted row in the `More` dropdown. It should not be placed in the top-level header action cluster because the desktop header is already dense with account, donation, and booking CTAs.
- **Mobile Navigation**: `/feedback` appears immediately after Classes as an accent-gold "After class / Share Feedback" action block so students can find it quickly after a class experience.
- **Footer Newsletter Area**: `/feedback` appears below the newsletter signup embed as an accent-bordered "After class / Share Feedback" card. Keep it out of the footer Navigation list so it reads like a purposeful post-class CTA instead of another utility route.
- **Links Page**: `/links` includes a featured bilingual "Post-Class Feedback Survey" card that routes internally to `/feedback` in the same tab. Keep it after active dated event cards and before evergreen media, therapy, schedule, and website links so students can find it quickly after class without burying current events.
- **Shared Nav Data**: `src/data/nav.js` includes `/feedback` so any future data-driven navigation surfaces inherit the route.
- **404 Redirect Engine**: `/feedback` is also represented in `src/pages/404.astro`, so mixed-case public links such as `/Feedback` or `/FEEDBACK` still resolve.

---

## 🧾 11B. Reimbursement Request Launch Page (`src/pages/reimbursement.astro`)

The `/reimbursement` page lets instructors, staff, and volunteers submit receipts for tax-compliant, audit-ready reimbursement of money they spent on LSP's behalf. Unlike the feedback page, it does **not** recreate the form or embed it in an iframe: it is a branded **launch page that opens the live Google Form in a new tab**.

### Why link out instead of embedding (important pattern)
The reimbursement Google Form **requires the respondent to sign in to Google** because it has a file-upload question (receipts) and collects verified emails. Google **blocks its sign-in flow inside a cross-origin iframe** whenever third-party cookies are restricted (now the browser default), producing the "Can't access your Google Account" error. The feedback page's hidden-`formResponse` POST trick also cannot help here, because that technique cannot carry file uploads. So the rule is:

> **Any Google Form that requires sign-in (file uploads or verified/collected email) must be linked out in a new tab, never iframe-embedded and never hidden-POSTed.** Only sign-in-free forms are eligible for the `feedback.astro` custom-form treatment.

### The Google Form backend
- Owned by the shared **`collab@latinasweatproject.com`** Workspace account (the "Hi, LSP!" account, browser authuser `u/1`), not a personal account. Public id `1FAIpQLScaDNlKHL4yQWRl5KvZZW-2JtQwb6Sm98cGAyJv4oVDzL4r6w`; editor id `1-hjb-uMZLK11M-UVR1UK4uu18mW8gYhotTADRUjsSiE`.
- Published with **"Anyone with the link"** responder access; auto-collects respondent email.
- Captures submitter + role, purchase date, vendor, amount, **expense category**, **business purpose** (the audit/tax justification), program, payment method, and reimbursement preference. A required **file-upload** question (up to 10 files / 100 MB) sends receipts to the collab account's private Drive, and a required **certification/attestation** checkbox confirms the expense is accurate, LSP-related, and not reimbursed elsewhere.
- Themed in brand mauve (`#b5a18d`) with the "The Latina Sweat Project" banner header. Google Forms header images need a minimum of 800x200px (the square `logo.png` is rejected; the wider `logo - LSP` banner asset works).

### Visual structure (mirrors the feedback page)
- Standard `<Layout />` + `<Header />`, a `bg-off-black` dark intro band with an `text-accent-gold` uppercase eyebrow and Rubik hero headline, then a warm `#f5ede3` body.
- Main white card holds the copy, an amber sign-in heads-up note, a prominent `bg-off-black` "Start your reimbursement request" CTA that opens the form in a new tab (`target="_blank" rel="noopener"`), and a numbered "How it works" list, instead of form controls.
- Sticky dark "Before you submit" sidebar with accent-gold left borders, plus the contact line (`fez@latinasweatproject.com`).

### Navigation exposure
Intentionally **not** linked from the header, footer, links page, or `nav.js`: this page is shared manually with the people who need it. It is still represented in the `404.astro` redirect engine (`reimburse` -> `/reimbursement`) so mixed-case links like `/Reimbursement` resolve.

---

## 🔗 12. Silent Case-Insensitive Redirections Engine (`404.astro`)

Because physical flyers and social bios are susceptible to casing discrepancies (e.g. `/LSPgala` vs `/lspgala`), the 404 page acts as an intelligent redirect engine.

```mermaid
graph TD
    User["User Types: /LSPGala or /silentAuction"] --> Astro404["Astro 404 Page (Fallback)"]
    Astro404 --> JSNormalize["Normalize: pathname.toLowerCase()"]
    JSNormalize -- Includes 'lspgala' --> RedirectZeffyGala["Redirect to: Zeffy Fundraising Page"]
    JSNormalize -- Includes 'silentauction' --> RedirectZeffyAuction["Redirect to: Zeffy Auction Page"]
    JSNormalize -- Includes 'reimburse' --> RedirectReimburse["Redirect to: /reimbursement"]
    JSNormalize -- Includes 'forms' --> RedirectLocal["Redirect to: /forms"]
    JSNormalize -- Includes 'feedback' --> RedirectFeedback["Redirect to: /feedback"]
```

### The Redirect Script
The engine is written in standard vanilla JavaScript inside a client-side `<script>` block in `src/pages/404.astro`:

```html
<script>
    // 1. Grab pathname and normalize casing immediately
    const path = window.location.pathname.toLowerCase();
    
    // 2. Perform includes checks and redirect to target URL
    if (path.includes("lspgala")) {
        window.location.href = "https://www.zeffy.com/en-US/donation-form/latina-sweat-project-gala-fundraising";
    } else if (path.includes("silentauction")) {
        window.location.href = "https://www.zeffy.com/en-US/ticketing/latina-sweat-project-gala-silent-auction";
    } else if (path.includes("galaraffle")) {
        window.location.href = "https://www.zeffy.com/en-US/ticketing/latina-sweat-project-gala-raffle";
    } else if (path.includes("marketing")) {
        window.location.href = "https://sites.google.com/gosuperdope.com/brandhq/home";
    } else if (path.includes("intake")) {
        window.location.href = "https://docs.google.com/forms/d/e/.../viewform";
    } else if (path.includes("reimburse")) {
        window.location.href = "/reimbursement"; // Internal route redirect
    } else if (path.includes("forms")) {
        window.location.href = "/forms"; // Internal route redirect
    } else if (path.includes("feedback")) {
        window.location.href = "/feedback"; // Internal route redirect
    }
</script>
```

Campaign aliases that must match exactly (not `includes`) sit at the top of the chain: `/finishline`, `/collectivefinishline`, `/finish-line`, `/marathon` -> `/finishline` (The Collective Finish Line, Sep 30, 2026), with a guard so `/finishline` itself never redirects to itself. The same exact-match pattern serves LSP Giving Tuesday (`/givingtuesday`, `/giving-tuesday`, `/lspgivingtuesday`, the join and kit pages, `/give/<slug>`) and, since Nov 19, 2026, `/posada` (`/posada`, `/posadas`, `/lspposada`, `/lspposadas`, `/craftdays`, `/craft-days`, `/posadacraftdays`, `/posada-craft-days`, any case, guarded so `/posada` never redirects to itself).

> [!TIP]
> **Best Practice for Marketing Campaigns:**
> When launching a new physical flyer with a short URL:
> 1. Do **not** create a dedicated routing rule in the hosting configuration.
> 2. Simply add a new `else if (path.includes("your-campaign"))` redirect inside `404.astro`.
> 3. This guarantees the URL is case-insensitive, highly resilient, and redirects instantly.
> 4. When creating a new page in `src/pages/`, add a matching case-insensitive `404.astro` redirect whenever the URL may appear on flyers, social bios, QR codes, texts, or spoken instructions.

---

## 📈 13. Analytics & Conversion Tracking

The shared analytics base lives in `src/layouts/Layout.astro` and must keep both configured tags active:

- GA4 measurement ID: `G-RW22LK0G9J`
- Google Ads destination ID: `AW-17990206229`

The layout exposes `window.trackConversion(eventName, params)` and delegates GA4 events through `window.gtag("event", eventName, params)`. Do not add Google Ads event snippets or `send_to` conversion labels for new actions unless the exact label has been created in Google Ads. The default operating model is to mark GA4 events as key events and import those key events into Google Ads.

Tracked website intent events:

- `class_booking_start`: class booking intent from schedule CTAs, Mariana Tek fallback schedule links, in-page schedule widget jumps, the Father's Day class CTAs, and Southside Social Zeffy registration CTAs.
- `event_registration_start`: outbound event registration intent for non-class ticketed events (Zeffy ticketing pages).
- `feedback_start`: internal click intent into the post-class feedback survey, including the featured `/links` feedback card.
- `contact_form_submit`: successful Xplor contact form submission only after the embedded Xplor API renders its success alert for form `8189caeb-de28-43fc-8cf7-858529bcf767`.
- `membership_purchase_start`: pricing/buy intent from the Mariana Tek external buy fallback on `/pricing`.
- `donation_click`: outbound support donation CTAs that leave for Zeffy.
- `app_download_click`: outbound iOS and Android LSP Studio app downloads with a `platform` parameter.
- `givingtuesday_page_click`: internal clicks into `/givingtuesday` from the homepage band and the `/links` card (Nov 2026).
- `posada_page_click` / `posada_calendar_click`: internal clicks into `/posada` (#signup) and downloads of the December 19 calendar file from the homepage band and the `/links` card (Nov 2026).
- `cybermonday_page_click` (`header_cybermonday_band`), `cybermonday_email_click` (`cybermonday_page`, `cybermonday_giftcards`), `cybermonday_map_click` (`cybermonday_page`): the Cyber Monday Mega Sale band and page (Nov 30 to Dec 4, 2026). The page's two "Buy online" buttons use the existing `membership_purchase_start` with `data-conversion-provider="mariana_tek"` (contexts `cybermonday_hero`, `cybermonday_how_to_buy`).
- `newsletter_signup_start`: first interaction with Zeffy newsletter iframe embeds. This is an intent/start signal only because the cross-origin iframe does not expose reliable submit completion to the parent page.

Use stable attributes on CTAs instead of text matching:

```astro
data-conversion-event="class_booking_start"
data-conversion-context="schedule_trouble_link"
data-conversion-provider="mariana_tek"
```

For iframe engagement starts, use `data-conversion-interaction-event`. For successful form events that should not fire on click, use a page-specific success hook such as the contact form's `data-conversion-success-event`.

Mariana Tek embeds are cross-origin web integrations. Do not add tracking attributes to the Mariana widget containers or change `data-mariana-integrations` values. The site tracks only the booking CTAs it controls around those widgets; actual reservation starts/completions inside the embedded widget require Mariana Tek/GA4 configuration or Mariana webhooks outside this static Astro page.

QA expectations:

1. Confirm the base GA4 and Ads config calls are still present on every `Layout` page.
2. In a browser, temporarily wrap `window.gtag` or inspect `window.dataLayer` to confirm CTA clicks emit the intended event names and parameters.
3. Do not promote old page-view conversions such as the About Us Google Ads conversion as the main Smart Bidding signal once these meaningful GA4 events are active.
4. Confirm Mariana Tek widget containers remain unmodified except for their original `data-mariana-integrations` attributes.

Search Console readiness:

- Public conversion pages should remain indexable and present in the generated sitemap: `/schedule/`, `/pricing/`, `/contact/`, `/classes/`, `/links/`, and `/impact/`.
- Internal, admin, noindex, and redirect-only routes must be excluded from the sitemap filter in `astro.config.mjs`.
- Use the `robots` prop on `<Layout />` for any future page that needs a non-default robots directive, and use the named `head` slot only for extra verification/meta tags that must render in `<head>`.
- Pages that rely on embedded booking, pricing, donation, or newsletter widgets still need meaningful static content around those embeds. Search Console may classify a widget-heavy public page as a soft 404 if Google can fetch the URL but sees too little page-specific content before or around the embedded experience.

---

## Giving Tuesday (`/givingtuesday`, `/givingtuesday/join`, Nov 19 to Dec 1, 2026)

LSP Giving Tuesday 2026: Tuesday, Dec 1, goal $15,000, gifts count from Thu Nov 19 through 11:59 pm Central on Dec 1. Campaign and copy by Lizett Galan (development lead). Gifts are made on Zeffy (peer-to-peer, one page per instructor); donations go to Latina Sweat Cares, a 501(c)(3).

**Identity: "one class becomes a movement" (Nov 17 2026 redesign).** The page makes Lizett's headline literal. White ground (#ffffff), one ink (#1e1e1e), Rubik in two weights only (400 and 700), sentence case. The LSP highlight yellow #FFDE59 is the studio floor and the belief block; studio mat colours come from the site palette (section 1: ink, teal #0f766e, clay #c7602d, sky #0369a1) plus the pink #d9467a and purple #6d4aa8 of the mats in LSP's own class photos; the board sits on Natural Sand #f5ede3; the close is ink. Photographs are real LSP photos, never named, with no type on them, and **newest first** (owner's note, Nov 17 2026: never lean on old archive photos): the hero wall and the 2026 chapter use only 2026 photos (ribbon cutting at Mural Park, Sweat Fest, the Gala, YTT graduation, Día de los Muertos, plus two May 2026 studio class frames from LSP's team Drive). An older photo may appear only in the timeline chapter of its own year, and only when its date is established by the site or a Drive folder name (today: one 2025 teacher training photo). Captions state event, place and month only. The photo list and sources live in `src/data/givingTuesdayPhotos.js` (one line per photo: a local crop or a Flickr stem). The join page keeps the graduation cohort photo (`graduation/hero.jpg`). Hard nos: chips, pills, eyebrow labels, two-colour headlines, bordered cards, accent bars, stars, rules, gradients, glows, shadows, emoji, confetti, marquees, generic fade-ups.

**Page order (`/givingtuesday`):**
1. **Hero, "one becomes many".** h1 "From one class" / "to a movement." (two lines). With it, a wall of LSP photographs: the one class photo (`wall/one-*`, the LCP image, preloaded) sits in a 2x2 cell (4x4 grid on phones at cols 2-3 rows 2-3; 6x3 grid at 768 px+ at cols 3-4 rows 1-2), and every other tile grows OUT of it: CSS keyframes start each tile translated onto the one photo (`--dx/--dy` in tile units), scaled 0.4 and transparent, and move it to its cell, delayed by distance from the one (about 0.4 to 1.6 s, slightly uneven). The second headline line then slides up out of its own line (1.55 s). Pure CSS, so it runs without JS; reduced motion shows the final wall. Phones: headline, wall (full bleed), then sub, phase line, Give. 1100 px+: headline left, sub/phase/Give right, wall full width below. The ONE photo is a full studio class in session (team bonding class, May 2026, Drive folder "[PHOTO] Team Bonding May 26'"); the 14 tiles around it are all 2026 (12 show on phones; the Día de los Muertos mariachi class and a Gala photo are 768 px+ only): ribbon cutting x3, Sweat Fest x3, Gala x3, YTT graduation x1, Día de los Muertos x3, the May 2026 studio class x1. Local crops: `public/images/givingtuesday/wall/<name>-{360,720}.webp` (the one: 480/960), 4:3, made by `scripts/prepare-givingtuesday-photos.mjs` (sharp; Drive originals read from `marketing/giving-tuesday-2026/drive-photos/picks/`). Sweat Fest and colour Gala photos are not copied: they load from the Flickr CDN like `/sweatfest` and `/gala` (`_w` 400 / `_c` 800 / `_b` 1024; the `_h` stems did not load from this page on Nov 17 2026, so the page stops at `_b`). The hero preload in `index.astro` reads the same data.
2. **The floor (the thermometer).** A day line ("14 days to Giving Tuesday", "Tomorrow is Giving Tuesday.", on Dec 1 "Ends tonight at 11:59 pm Central.", browser only), the big honest number (Svelte `Tween`), "raised of our $15,000 goal · N gifts so far", then `MatFloor.svelte`: a studio seen from above, 150 mats = $15,000, one mat = $100 (`givingCopy.floor.matCents`), with "Each mat is $100 toward our goal." under it. Phones draw 10 columns of sideways mats x 15 rows with a center aisle; 700 px+ draws 30 columns of upright mats x 5 rows. Funded mats unroll one after another: the body scales out from one end while a darker roll travels along it, thins and is used up (keyframes driven by per-mat `--from/--to/--d`, two identical keyframe sets A/B so a changed mat restarts from where it was). A partly funded mat stays half rolled with its roll visible. The floor shows nothing until it is 35% in view (IntersectionObserver), then the whole wave takes about 3.2 s; when the live total rises while someone watches, only the new mats roll out. Past the goal, extra rows of mats spill out below the yellow room (capped at a second room's worth; the number stays true). States: live with gifts; $0 (empty room with mat outlines, "Help us raise $15,000", "Roll out the first mat."); RPC down or loading (yellow room, no outlines, no number); after `ends_at` ("Together we raised $X"). Screen readers get one sentence ("A studio floor of 150 mats. 62.4 are rolled out. Each mat is $100 toward our goal.") and the polite live total; the SVG is `aria-hidden`.
3. **Pick your mat.** A radio group styled as 56 px tiles ($25, $50, $100 preset, $150, $250, Other with a number field). The pick previews on the floor as white ghost mats from the funded edge forward, with a line like "$50 rolls out half a mat." (`matWords()`). The Give button links to `withAmount(give_url, dollars)`: Zeffy peer-to-peer pages open the donation form with the amount filled in when the URL carries `?amount=<dollars>&donate=true` (checked by hand on the live page Nov 17 2026: `amount=137` showed "$ 137" with one-time selected and the presets unselected; nothing was submitted). Only then does the button say "Give $100"; with the `/donate` fallback it says "Give" and the URL is unchanged. The story's ask and the close use the same picked link.
4. **"How we got here", a dated timeline** (`givingCopy.story`; Lizett's words cut and ordered, every other line marked NEW in the data file with its site source). A plain h2, then chapters on one vertical line at the left (2 px track, an ink fill that draws down as you scroll: `--p` = how far a reading line 62% down the viewport has travelled toward the last dot, set from a captured document `scroll` listener; `--end` = the offset of the last chapter, measured with a ResizeObserver). Each chapter has a 12 px dot on the line, open (2 px ink ring) until the line reaches it, then filled. The YEAR is the anchor, set very large in Rubik 700 (no chip or label). 2022: "What started as a few pop-up yoga classes in Little Village" + the rest of her sentence (year: about.astro "Founded in 2022"). 2023 and 2024: two or three site numbers each, from impact.astro "Previous Years" (attendees, yoga mats donated, $27,000 donated to nonprofits). 2025: "Since 2022, you've helped us grow..." + the "Classes a month in 2025" chart (columns grow when half in view) + Morgan Street Studio opening and 45 certified instructors (impact.astro 2025 milestones) + one small teacher training photo. **2026 (now)**: the biggest year (clamp 6 to 17 rem) and the only one with a photo per moment: August 7 graduation, August 22 Sweat Fest at 18th & Peoria, September 25 Annual Gala at MCA Chicago, October pop-ups and Día de los Muertos at La Villita Park, November 15 ribbon cutting at Mural Park (classes from Nov 16), then "We've moved from" / "pop-ups" / "to Morgan Street Studio" / "and now to our temporary home at Mural Park." (40%, 65%, full ink) and "Through every transition...". **What's next** ends the line (a 20 px dot that turns yellow when reached): "Giving Tuesday, December 1", the "Together, we've brought wellness..." line, the belief line in a yellow block, "Your generosity will help support:" and the five lines, "Will you make a gift today?" + Give (picked amount). Phones: line 6 px into the gutter, chapters indented 30 px, photos full column width; 768 px+: indent 72 px; 1024 px+: early years and 2026 moments are two columns (year or month left, words or photo right). No pinning, no scroll-jacking; without JS or with reduced motion the line is drawn in full and every dot is filled.
5. **Instructor board** on sand: faces first (64/80 px circles or initials), name, optional why, and each instructor's own mat (14 px, one of the mat colours) that unrolls toward $150 when the board scrolls into view (90 ms stagger, the roll visible while short of $150). Reaching $150: the mat is fully out, a 5 px yellow ring closes around the face, and "$X · Reached $150" in 700. Two CSS columns at 1024 px+ when more than 6 rows. Hidden when `board_open` is false or the list is empty.
   - **The top five race (Nov 19, 2026; owner's ask: "a fun leaderboard for top 5").** After the summary line and above the list: an h3 "The top five so far" (`givingCopy.board.leadTitle(n)`: "The top three so far" / "four" when fewer show), then up to five lanes, one per instructor, in `src/components/givingTuesday/GivingLeaderboard.svelte`. Each lane: a big rank numeral (Rubik 700, right-aligned in one fixed column so every mat starts at the same x), a mat in that person's list colour that unrolls from the left to `raised / leader's raised` of the lane (leader full, minimum 24% so the shortest still reads as a mat) over a faint outline of the full run (the floor's mat outline), and their face (avatar or initials) riding the unrolled end where the row mats carry their roll; name (700) and amount (`money()`) under the lane. The leader's lane is larger (phones: face 64 vs 48, mat 20 vs 14 px, numeral 3.5 vs 2.25 rem; 768 px+: 96 vs 64, 26 vs 18, 6 vs 3.5 rem). On entry (the board's `.gt-seen` trigger) mats scale out and faces travel with them, 1.1 s, `cubic-bezier(0.3, 0.7, 0.3, 1)`, staggered 140 ms by rank; the yellow ring closes around a face that has reached $150 once it arrives. Live reorders move with `animate:flip` (650 ms). Reduced motion: final state, no travel. Each lane is one link to that person's give link (same href/target/rel as the rows), named by a visually hidden "1. Name, $235 raised. Give through Name."; the drawing and the visible words are `aria-hidden`. Shown only when at least 3 people have raised more than $0 (3 or 4 show as 3 or 4). Then an h3 "All instructors" over the unchanged list (every instructor, the top five included). Under 3 people with money: no race and no "All instructors" heading, the list as before. No badges, medals, crowns or cards: rank is the numeral and the scale, fun is the race.
   - **One rule set** (`src/lib/givingTuesday/leaderboard.js`, used by the page, the homepage band and the /links card): order = amount raised (most first), then first name, then full name (`localeCompare`, `sensitivity: "base"`); position in that order is the rank (no "T-2"); `topRaisers()` = people with more than $0, at most 5, or none when fewer than 3; `matShare()`; `campaignGiveUrl()` (campaign `give_url`, else `/donate`); `reachedGoal()`. The list palette lives there too (`BOARD_MATS`) with a lifted set for ink (`BOARD_MATS_ON_INK`: #2bb3a3, #e2804e, #ec6b9b, #3f9fd8, #a487dc).
   - **`#gt-board-h`**: the board renders only after data arrives, so the page scrolls to it once when the URL carries that hash (`scroll-margin-top: 120px` clears the header and countdown band). The homepage band and /links card link there ("See all instructors").
6. **Ink close:** employer matching, share button + #LSPGivingTuesday, then the headline once more, large, with a yellow Give (picked amount), the thank-you line, 501(c)(3) + EIN.

**Phases** (`phase()` in `src/data/givingTuesday.js`, Chicago time): `before` (before `starts_at`), `early` (open, not yet Dec 1), `today` (Dec 1 in Chicago, until `ends_at`), `after` (thank-you state; the Give button still works). SSR renders `early`; the browser corrects it.

**Instructor board data:** sorted by amount raised, then name. Avatars: `/images/popup/instructors/<avatar>-160.webp`; a failed or missing avatar falls back to initials. A row with no `give_url` links to the campaign `give_url`, which falls back to `/donate`.

**Data contract:** `supabase.rpc("giving_public", { p_campaign: "giving-tuesday-2026" })`, polled every 25 s only while the tab is visible (`src/lib/givingTuesday/live.js`), 8 s timeout, last good payload kept on screen on errors. Sign-up posts to the `giving-signup` edge function via `supabase.functions.invoke` (non-2xx body read with `error.context.json()`), Turnstile rendered explicitly with the site key from the RPC. Reason codes map to plain messages in `GivingSignupApp.svelte`. Donor names never appear anywhere.

**Join page (`/givingtuesday/join`):** unlisted, `noindex, nofollow`, excluded from the sitemap, not in nav. Big headline, one lead line, the cohort photo, then the four facts of the ask (left) beside the form (right) at 1024 px and up, stacked on phones. The prize is never named unless the RPC sends `prize_label`. When `signup_open` is false the form is replaced by a closed state.

**Dev mock (dev server only, stripped from production by `import.meta.env.DEV`):** `?mock=<0..40>&total=<dollars>`, plus `now=<ISO>` (phase), `mock=fail`, `board=closed`, `signup=closed`, `prize=<text>`, `giveurl=1` (the real Zeffy campaign URL, so the picker shows "Give $100" and prefills), `tick=1` (the total rises $137 per poll and polling drops to 3.5 s, to watch new mats roll out), `reason=<code>` (join page error). Leaderboard (with `total` > 0): `raised=<n>` (only the first n rows have money; 2 = no race), `tie=1` (ranks 2 to 4 share one amount), `long=1` (Lucia Del Rincon Martinez and Ruthie Maldonado-Delwiche lead), `shuffle=1` (with `tick=1`: amounts reshuffle each poll, to watch the race reorder). Mock rows use the existing avatar slugs so photo and name always match; amounts are fake.

**Motion rules:** every animation means something (one becomes many; a mat unrolls; a column grows to its number; the timeline line draws as time moves forward; an instructor's mat reaches $150). Transforms and opacity only. No scroll-jacking or pinning. `prefers-reduced-motion`: the hero wall and second headline line are shown complete, mats and columns are drawn at their final state (a half-funded mat still shows its roll), no ghost animation.

**Share card:** `public/images/givingtuesday/givingtuesday-og.jpg` (1200x630) from `scripts/render-givingtuesday-og.mjs`: yellow panel with the whole LSP logo, "LSP Giving Tuesday", the headline and "Tuesday, Dec 1" on the left, the class photo on the right. Both pages use it. Aliases in `404.astro`: `/giving-tuesday`, `/lspgivingtuesday`, any case.

**Instructor links and kits** (full notes: `docs/giving-tuesday-2026/02-instructor-links-and-kits.md`). Both unlisted, `noindex, nofollow`, out of the sitemap, share card = the campaign card, copy in `givingPersonCopy` / `givingKitCopy`.
- **`/give/<slug>`**: `404.astro` sends any-case `/give/<slug>` to the static `/give/?i=<slug>` (query kept). `GivingPersonApp.svelte`: white page, the instructor's face (112/144 px circle or initials; yellow ring at $150), "LSP Giving Tuesday" in 700, h1 "Help {name} raise $150.", their why in quotes, their own teal mat (22 px, the board's unroll) with "$X of $150" or "$X · Reached $150", the phase line, "Your gift counts toward {first}'s total and our $15,000 goal.", the picker tiles and Give (their Zeffy page, else the campaign one, else `/donate`), a link back to `/givingtuesday/`, the class photo (right column at 1024 px+, full bleed on phones). Anything else (no slug, not listed, RPC down): "Give to LSP Giving Tuesday." with the campaign Give. SSR renders that fallback; an inline head script hides it only while a slug loads (max 5 s).
- **`/givingtuesday/kit/?i=<slug>`**: `GivingKitApp.svelte`, phone first: h1 "{first}, here is your share kit.", the short link in large 700 type with Copy / Share / Open your page, three captions each with Copy / Share, then the two images with Download / Share. Without a slug: a name picker from the board list. Buttons are the page's 8 px ink buttons and the outlined 2 px variant; no cards or fills behind text.
- **Per-person share cards** (`npm run giving:cards`: `scripts/sync-giving-instructors.mjs` then `scripts/render-giving-instructor-og.mjs`): a static `/give/<slug>/` (`src/pages/give/[slug].astro`, from `src/data/givingInstructors.json`) for each approved instructor, with title "Help {name} raise $150 | LSP Giving Tuesday" and its own 1200x630 card `public/images/givingtuesday/give/<slug>-og.jpg`: flat #FFDE59, ink, Rubik 400/700, the whole logo top left, then "LSP Giving Tuesday", "Help {first}" / "raise $150" (76 px, 84 to 92 px with no why, shrinking or taking a line of its own for a long name), their why in quotes with a hanging opening mark (27 down to 22 px, max 4 lines, cut at a word with "…" when longer; emoji left off), "Tuesday, Dec 1", bottom-aligned in a 520 px column. The photo is the pop-up avatar's large transparent cutout standing on the yellow at the right, bottom edge anchored, as big as it can be while its outline stays 36 px clear of every line and the face box stays in frame; fallback is the 320 px avatar in a 300 px white circle. Run it after approving someone, then commit the JSON and cards and push.
- **Kit images** (`src/lib/givingTuesday/kitCanvas.js`, drawn in the browser, no files per person): 1080x1350 feed (yellow panel 700 px, photo below) and 1080x1920 story (yellow panel 1110 px, type kept below 272 px). Same identity as the share card: flat #FFDE59, ink, Rubik 400/700, the whole logo top left, the `wall/one` class photo, type only on the yellow. Words: "LSP Giving Tuesday", "Help {first}" / "raise $150", "Tuesday, Dec 1", the short link. Every line is measured and shrinks to fit; a long first name may take its own line.
- **"7 days. 7 memories. 1 community." (Nov 23, 2026).** Top of the kit (under the h1, above "Your link"), only Nov 23 to Nov 30 Chicago time (Nov 23 previews Day 7 with "Starts tomorrow..."; gone from Dec 1). `GivingMemoryWeek.svelte`, words in `givingMemoryWeek` (one `days` row per day), images in `src/lib/givingTuesday/memoryCanvas.js`. A row of seven tappable dates (today preselected, "Today" under it), the day's title, prompt and tip, then four numbered steps in plain bold text: "1. Add your photo" (optional; decoded in the browser, EXIF honoured, max 2400 px, never uploaded; drag inside the photo window only, `touch-action: none` there, zoom 1x to 3x, Remove), "2. Write your memory" (optional, 160 max, kept per day in localStorage; Day 1 prefills their sign-up why whole, and a longer why sets that day's limit to its length), "3. Share it" (Story/Post preview, capped at 62svh under 900 px so the whole card shows; Share solid where files can be shared, Download outline, else Download solid; files `lsp-giving-tuesday-day-N-<slug>-story.jpg`), "4. Post your caption" (Copy/Share, Copy link), then "How to post it" as a numbered list. Images: flat #FFDE59, ink, Rubik 400/700, whole logo; four states (prompt only as a big headline; words large under a small prompt; photo-led states with compact type above a full-width photo: story photo at least 1000 px tall with no words and 700 px (aim 860) with words, post 720 and 520 (aim 620)). Default crop anchors a tall photo at 35% from the top. Type never on the photo, never under 30 px (story) or 28 px (post); story ink stays between 250 px and 1620 px. Dev only: `?now=YYYY-MM-DD`.
- The public `/givingtuesday` board is unchanged: each row is already one link to the instructor's Zeffy page, and a name link inside it would nest anchors.

**Homepage and `/links` placements (Nov 19, 2026).** `GivingTuesdayHomeBand.astro` (homepage, right under "Our new home", dark slot) and `GivingTuesdayLinksCard.astro` (`/links`, first card, white) share `GivingMatFloor.astro` and `src/lib/givingTuesday/placement.js`.
- **Look.** Homepage: the campaign's ink close (#1e1e1e), white type, Rubik 400/700, sentence case, one yellow (the floor and the button). Floor LEFT, copy RIGHT at 1024 px+; phones stack kicker, headline, sub, meter, floor, button. `/links`: the same on white with an ink button. Words: "LSP Giving Tuesday" (a plain bold line, not a label), Lizett's headline and sub, the meter, "Each mat is $100 toward our goal.", button "Pick your mat" (the picker's own title) -> `/givingtuesday`. Spanish for `/links` lives in `givingPlacementCopy` (headline "De una clase a un movimiento.", "Elige tu tapete", "Cada tapete es $100 para nuestra meta.").
- **The floor.** `GivingMatFloor.astro` is a static SVG of `MatFloor.svelte`'s phone layout (10 sideways mats per row with a center aisle, 15 rows, 150 mats = $15,000, same colours, same deterministic order), used at every width (it pairs better with a text column than the 30-wide layout). No Svelte ships: `placement.js` sets `--from/--to/--d` per mat and swaps two class generations, so the keyframes are `MatFloor`'s. Mats roll out once, when the floor is 35% in view (about 2.6 s for the wave); a later rise in the total rolls out only the new mats. Mat outlines are faint (16%) until the total is known, then 34%; past $15,000 the room is simply full (no spill rows here; the number stays true).
- **Live total.** The same transport as the campaign page: `startPolling` from `src/lib/givingTuesday/live.js` (giving_public RPC, 8 s timeout, polled every 25 s only while the tab is visible), loaded by a dynamic import only when a placement comes within 600 px of the viewport, so supabase-js is never part of the homepage's first load. States: **loading or RPC down** keep the server-rendered "$15,000" / "is our goal." with faint outlines (never a number that reads as "$0 raised"); **$0** shows "$15,000" / "is our goal." / "Roll out the first mat." with outlines; **live** shows "$6,240" / "raised of our $15,000 goal" / "69 gifts so far"; past the goal "raised, more than our $15,000 goal". The meter reserves its height (two lines under the number), so nothing shifts when the total lands. Screen readers get one polite sentence; the SVG is `aria-hidden`.
- **Day line** (browser, Chicago calendar days, `daysUntil`): "12 days to Giving Tuesday", "Tomorrow is Giving Tuesday.", on Dec 1 "Ends tonight at 11:59 pm Central."; the server renders "Tuesday, Dec 1".
- **Auto-off** (`givingPlacementPhase(now)`, build time in each component and again in the browser): `campaign` until `givingFacts.endsAt` (11:59 pm Central, Tue Dec 1); then `thanks` until `givingPlacementsUntil` (end of Thu Dec 3, Chicago): "Thank you for showing up." + "Giving Tuesday is over, and you can still give any time." (the page's own `phases.after` lines), and only when the RPC answers with a real total "Together we raised $X" / "N gifts, toward our $15,000 goal." with the floor; the button becomes "See the Giving Tuesday page"; then `off`: nothing renders, and `data-gt-until` removes the band, card and bubble from a stale build. **By hand:** `showGivingHomeBand` / `showGivingLinksCard` in `src/data/givingTuesday.js`.
- **Dev only** (`import.meta.env.DEV`, absent from `dist`): `?now=<ISO>` for the phase and day line, plus the campaign page's mock params (`?mock=5&total=6240`, `?mock=0`, `?mock=fail`).
- **The top five race in both placements (Nov 19, 2026).** The same `GivingLeaderboard.svelte` and the same rules as `/givingtuesday` (`src/lib/givingTuesday/leaderboard.js`), from the same `giving_public` payload (no second call). Each placement carries an empty `[data-gt-leaders]` box (hidden, server-rendered, so first paint is unchanged); when the RPC answers in the campaign phase with `board_open` and at least 3 people with money, `placement.js` dynamically imports `src/lib/givingTuesday/placementLeaders.svelte.js`, which mounts the component (compact sizes: faces 40/52 px, 44/60 from 768 px) and unrolls it once a quarter in view. Nothing about it (Svelte, the component) loads before the placement is near the viewport and the data qualifies. Loading, RPC failure, $0, fewer than 3 with money, board closed, the thanks phase and `data-gt-until` all leave the box hidden (`display: none`), so no gap. Each lane links to that person's give link (else the campaign link, else `/donate`); under the race a plain underlined link "See all instructors" -> `/givingtuesday/#gt-board-h` (44 px tap height).
  - **Homepage band**: tone "ink" (white words, the lifted mat colours, faces on #3a3a38, yellow ring unchanged), English only like the rest of the band. Under 1024 px between the floor and "Pick your mat"; from 1024 px the two columns stay as they were and the race runs the full width of the band in a row of its own beneath them (the lanes take the whole container and step up from the compact sizes: faces 52 px, the leader 72 px, mats 16 and 22 px), so neither column is left with a hole beside it. "See all instructors" under it goes to the board on /givingtuesday. `data-gt-leaders-on` on the band switches the grid; without the race the grid is exactly as before. Layout shift: the data is fetched when the band is 600 px away, so the race is normally in place before the band is on screen; it grows the band downward only, and scroll anchoring keeps the reader's place if it lands while the band is above the viewport.
  - **/links card**: tone "light" (ink on white, the list's own mat colours), between the floor and the button, every added string a `.lang-en` / `.lang-es hidden` pair (`givingPlacementCopy.leadTitleEs` "Van a la cabeza", `leadLabelEs`, `seeAllEs` "Ver a todos los instructores"); the component carries its own `:global(.lang-active-es) .lb` rules because the card's scoped rules do not reach Svelte-rendered spans. Instructor names and amounts stay as they are. The card root stays a div (no nested links).
- Tracking: `givingtuesday_page_click`, contexts `home_givingtuesday_band`, `links_givingtuesday_card`.

**Site-wide countdown band (Nov 19, 2026).** `src/components/GivingTuesdayHeaderBand.astro`, rendered by `Header.astro` as the first thing inside the fixed `#header-wrapper`, so it is on every page that uses the shared header. One slim line of type, ink (#1e1e1e) on the campaign's flat yellow (#FFDE59), Rubik 400/700, the whole band one link to `/givingtuesday` (44 px tall on phones, 40 px from 1024 px). Yellow, not ink, because it sits above the white header: ink would sandwich the header between two darks on the dark-hero pages, and yellow is the campaign's own signature. Words: server and no-JS "**LSP Giving Tuesday** is Tuesday, Dec 1"; before the day "**LSP Giving Tuesday** is in 11 days 23 hrs 59 min" (minutes drop under 480 px while a day or more is left, hours too under 360 px); on Dec 1 (Chicago) "**LSP Giving Tuesday** is today", plus "· Gifts count through 11:59 pm Central tonight." from 768 px; "Give" and a plain arrow at the right edge (arrow hidden under 360 px). It ticks once a minute on the minute, no seconds; tabular figures; the link has one stable accessible name ("LSP Giving Tuesday, Tuesday December 1. Give now", "LSP Giving Tuesday is today. Give now" on the day) and the words are `aria-hidden`. Dates: `givingFacts.endsAt` only (the day starts 24 h before endsAt + 1 s, i.e. Dec 1 06:00 UTC). After `endsAt` it is not rendered at build time and a stale build removes it before paint, so no gap is left. It scrolls away with the page: `Header.astro`'s script lifts the fixed wrapper by up to the band's height on scroll (direct tracking, not an animation), so the nav settles at the top and nothing sticky is involved. Not shown while the studio outage banner (`statusBanner.active` in `src/data/studioStatus.js`) is on, and skipped on `/givingtuesday*`, `/give*`, `/checkin`, `/photobooth`, `/waiver`, `/inventory`, `/shifts`, `/subs` (`GIVING_BAND_SKIP` in `Header.astro`). `/links` has no shared header, so its own card is the placement there. **By hand:** `showGivingHeaderBand = false` in `src/data/givingTuesday.js`. **Dev only:** the same `?now=<ISO>` param (honoured only when the dev server renders `data-dev-now` and the host is localhost). Tracking context `header_band`.
- **The mats and the figure (progress toward the goal, Nov 19, 2026).** A row of 15 upright mats, one per goal / 15 ($1,000 of $15,000, the owner's call), drawn as a small slice of `MatFloor.svelte`'s wide floor: the same colour order (its `COLORS` and `colorOf`, copied into the band), about 1 : 2.8, softly rounded, faint ink outlines (34%) for mats not yet reached, each mat unrolling top to bottom with its darker roll at the leading edge, thinning as it is used up. Funded mats lie fully unrolled, the current one part unrolled with its roll, the rest are outlines. Under 1024 px the row lies under the wording (mats 6.5 x 18 px; the band grows from 44 to 56 px on phones and 50 to 56 on tablets, always, so nothing moves when data lands); from 1024 px it is a compact row (8 x 22 px) before "Give" inside the unchanged 40 px band. The figure "**$555** / $15K" (raised over goal: whole dollars under $1,000, then one decimal in K with ".0" dropped, both rounded down; goal from the data) always sits right after the mats in a reserved place, so mats, figure and "Give" read as one group. Phones under 380 px drop the hours from the countdown (under 480 px the minutes), so the line never wraps or truncates. The day note "Gifts count through 11:59 pm Central tonight." now shows from 1280 px. Amount: one plain `fetch` POST to `/rest/v1/rpc/giving_public` with the publishable key (no supabase-js, never blocking paint), `total_cents` over `campaign.goal_cents`, cached in `localStorage` (`lsp-gt-band-total`) for 5 minutes with no fetch while fresh. Minimum: any money on the current mat shows at least 2 px of body under its roll; $0 shows the first mat's waiting roll; at and past the goal all 15 are unrolled. First visit: the mats unroll in sequence from the first roll (each 0.6 s, the page's `cubic-bezier(0.3, 0.7, 0.3, 1)`, staggered, well under 1.5 s); afterwards they only move when the number changed since that browser last saw it; reduced motion shows the final state. Loading: the inline script reveals the 15 mats as ghost outlines before first paint (no roll, no colour, no figure), then they unroll when the number lands, with no shift. Fetch failure or nonsense data, and no JavaScript: no row at all, the band is the single line (44 px on phones; a one-time collapse in the failure case, which Header's spacer follows). Accessible name gains ", $555 raised of $15,000" once. **Dev only:** `?bandtotal=<dollars>`, `?bandtotal=fail` and `?bandtotal=hold` (loading) (localhost and dev server only, cache untouched).

**Donor match (Nov 30, 2026).** An anonymous donor matches gifts to LSP Giving Tuesday, up to $5,000 in total, for gifts made Mon Nov 30 and Tue Dec 1 (Central). Single source: `givingMatch` in `src/data/givingTuesday.js` (amount, `startsAt` 2026-11-30 06:00 UTC, `endsAt` = `givingFacts.endsAt`, the headline "Every gift matched.", the detail line, the short line "Every gift matched through Dec 1.", its Spanish for `/links`, the `/give` detail line, the social caption, the kit caption line). Never name or hint at the donor, no pronoun for the donor, never state how much has been matched, never say whether the match counts toward the $15,000 goal; no totals or meter maths changed. Placements, each one plain line of the page's own type (no chips, cards or accents): `/givingtuesday` hero, the headline (700, the sub's size) and the full line UNDER the Give button, so Give keeps its place above the fold on a phone; `/give/<slug>` and `/give/?i=`, the short line in 700 just above the amount picker with one small regular `giveDetail` line under it ("An anonymous donor is matching gifts, dollar for dollar, up to $5,000 in total."); the homepage band and the `/links` card, the short line in 700 under the sub (campaign state only; `/links` EN/ES); the site-wide header band, the short line as a second "·" note after the day's words from 1024 px, hidden by its script whenever the line would be cut (on Dec 1, where it and the day's "Gifts count through 11:59 pm Central tonight." note cannot both fit, the match takes the note's place; both show where both fit) (phones keep the band as it was: two lines already, under the Cyber Monday band); the instructor kit, a note at the top (headline + full line + a link down to the graphics), `kitLine` added to every caption through the `{match}` slot (`matchSlot()`, the three kit captions and the seven memory-week captions; the memory-week canvas drawing is unchanged), and a "Match graphics" section after the instructor's own images with Download/Share for `public/images/givingtuesday/match/lsp-giving-tuesday-match-post-v2.jpg` (1080x1350) and `-story-v2.jpg` (1080x1920), the social kit's announce graphics, type-only in the kit images' identity (`marketing/giving-tuesday-2026/match/social-kit/render-kit.mjs`, untracked; the first two files stay published but unused, since instructors may have them cached). **Off switch:** `givingMatchShowing(now)` is false outside the window or when `showGivingMatch = false` (by hand). Build time: each Astro placement renders only when it is true and the Svelte pages get it as the `matchOn` prop. Browser: `GivingMatchGate.astro` (inline, before paint) removes any `[data-gm-until]` element outside the window, and the Svelte pages re-check with `src/lib/givingTuesday/matchClock.js` on mount and with their clock, so a stale build drops every match element after 11:59 pm Central on Dec 1 with no gap left. Dev only: `?now=YYYY-MM-DD` (noon in Chicago that day) or an ISO instant. **Wording rule (owner, Nov 30 evening):** no dollar cap in any headline, short line or caption; "up to $5,000 in total" appears only in the smaller detail lines (`givingMatch.line`, `givingMatch.giveDetail`) and on the graphics.

---

## Posada Craft Days and LSP Posadas (`/posada`, Nov 24 to Dec 19, 2026)

**Nov 23, 2026: the event has a name and tickets.** The event is **LSP Posadas** (Fez named it "Una Posada, Un Hogar" on Nov 23 and set it back to "LSP Posadas" on every surface on Nov 25; the Zeffy link keeps the `una-posada-un-hogar` slug because Zeffy never changes a slug after publishing), the **LSP Grand Opening & Community Fundraiser**: Saturday, December 19, 2026, 6 to 9 pm at Mural Park; music, food, Lotería, festive activities, raffles; raising $10,000 toward a permanent home for LSP in 2027. Free tickets on Zeffy, pay what you can with $10 suggested: `posadaEvent.ticketUrl` (https://www.zeffy.com/en-US/ticketing/una-posada-un-hogar; Zeffy setup and banner in `marketing/una-posada/`). The save-the-date art says "LSP Posadas, Community Grand Opening" and is still the identity. The title on the homepage band, the /links card and the /posada #tickets section is Mynerve "LSP Posadas" on one line. Every surface now leads with the event and a "Get your free ticket" button (`posada_ticket_click`). To get ready, volunteers sign up for **Posada Craft Days**: Tue 11/24, Wed 11/25, Thu 12/3, Thu 12/10, Thu 12/17, one-hour shifts 4:30 to 8:30 pm at Mural Park, 924 W 19th Place, 4th floor. On 11/24 and 11/25 Bulls tickets for Saturday, November 28 are raffled at the end of every hour. We do not know what is being crafted: never name piñatas, ornaments, decorations or any item. No invented perks. Binding facts and copy rules: `marketing/posada-craft-days/BRIEF.md`.

- **Route** `/posada` (`src/pages/posada.astro`), public and indexable, not in the nav or footer. Aliases: `/posadas` and `/craftdays` in `astro.config.mjs` `redirects`; `404.astro` sends any case of `/posada`, `/posadas`, `/lspposada`, `/lspposadas`, `/craftdays`, `/craft-days`, `/posadacraftdays`, `/posada-craft-days` (trailing slash ok, hash kept) to `/posada`. Share card `public/images/posada/posada-og.jpg` from `scripts/render-posada-og.mjs`.
- **Single source of truth:** `src/data/posadaCraftDays.js` (`posadaEvent`, `craftDaysPlace`, `craftSlots`, `craftHours`, `craftDays` with each day's `end`, `craftRaffle` with `endsAt`, `craftForm`, `craftContactEmail`; never rename these exports or keys). Import dates from it; never restate them by hand.
- **Form contract:** the page posts to a hidden Google Form (Collab@ account) like `/movecrew`: no-cors `URLSearchParams`, one repeated `entry.N` per picked hour, the slot VALUES are the form's option labels (`craftSlots[].value`), honeypot + 3 s minimum, name and email remembered on the device. Entry ids and the action URL live only in `craftForm`; deleting or recreating a form question changes them and silently breaks the page. Form, sheet and ids: `marketing/posada-craft-days/README.md`.
- **Confirmation email:** Apps Script `PosadaConfirm.gs` in the Collab@ "Move Crew Volunteer Draft" project, trigger `onPosadaCraftSubmit` (ON_FORM_SUBMIT), one email per volunteer per day from membership@ with the `.ics` attached and calendar buttons; hosted calendar files in `public/posada/cal/` (`lsp-posadas-2026-12-19.ics` is December 19, 6 to 9 pm, with the ticket link since Nov 23; the file name is kept because sent emails link to it). Teardown after Dec 17: `uninstallPosadaCraftTrigger`. Details: the README.
- **Look** (the team's save-the-date `public/images/posada/lsp-posadas-save-the-date.jpg` IS the identity): warm white paper #fbf8f2, charcoal ink #2b2d36, one pen red #d8382e (the circle around the 19, "Posadas"), sticky-note yellow #f5e58a; Mynerve (loaded per page with a Google Fonts link) for a few display words only, Rubik for everything read, dates as Rubik 800 numerals; Permanent Marker (site-wide) for the raffle note title. Motifs: the hand-ruled calendar grid and the red pen circle. The save-the-date is used whole (or as a plain rectangular crop), laid on the paper at a slight angle. Never redraw or generate any illustration.
- **Page:** hero (Mynerve "Posada / Craft Days", one line, the five days, "Pick your hours" -> `#signup`, the pinned save-the-date), the sign-up (the shift picker IS a hand-ruled calendar, a red pen circle draws around each picked hour; the raffle sticky note beside the heading), then `#tickets` (the circled 19, "LSP Posadas", the event line, the $10,000 line, "Get your free ticket", calendar links, contact). The hero carries a "Tickets for December 19" link to `#tickets`; the success state offers the ticket link too.
- **Auto-hide on the page:** a day disappears once its last shift ends (Chicago), the raffle note and the "raffle" marks go after `craftRaffle.endsAt`, and when every day is over the form gives way to "Posada Craft Days are done..." with the save-the-date kept. Build time and in the browser.
- **Homepage and `/links` placements (Nov 19, 2026).** `PosadaHomeBand.astro` (homepage, light slot right after the Giving Tuesday band; copy LEFT, the save-the-date pinned RIGHT at 1024 px+, last on phones) and `PosadaLinksCard.astro` (`/links`, second card, the save-the-date small and pinned beside the title). Since Nov 23 both LEAD with the event: Mynerve "LSP Posadas" (one line), the event line, the $10,000 line in muted ink, then the solid ink "Get your free ticket" button (Zeffy, new tab) and "Add December 19 to your calendar"; then the calendar row; then, while craft days are open, a Mynerve "Posada Craft Days" subhead with the craft copy and an OUTLINED "Pick your hours" button (one solid button per surface). Both carry `PosadaCalendarStrip.astro`: one hand-ruled row under handwritten month names, the five craft days and "Sat 19" in date order. Days that are over are dimmed and crossed off with one pen line; the NEXT craft day gets a square of sticky-note yellow; the 19 is circled in red pen (two loops, drawn once when it is 60% in view; without JS or with reduced motion it simply shows) with "Posadas" written under it in red. Under the row: "Next craft day: Tuesday 11/24, 4:30 to 8:30 pm" ("Craft day today:" on the day), computed in the browser and rolling forward; the place line; the raffle sticky note until `craftRaffle.endsAt`; "Pick your hours" -> `/posada#signup` and "Add December 19 to your calendar" (the hosted `.ics`). `/links` Spanish lives in `posadaPlacementCopy` and `craftDaysEs` ("Elige tus horas", "Próximo día: martes 24 de noviembre, de 4:30 a 8:30 pm", "Agenda el 19 de diciembre").
- **Placement phases** (`posadaPlacementPhase(now)`, build time in each component and again in `src/lib/posadaPlacement.js`): `volunteer` until the last craft day ends (Thu 12/17, 8:30 pm); then `save-the-date` until `posadaPlacementsUntil` (end of Sat 12/19, Chicago): the event block and ticket button only, every craft day crossed off, the craft section hidden; then `off`: nothing renders, and `data-pc-until` removes the band, card and bubble from a stale build. **By hand:** `showPosadaHomeBand` / `showPosadaLinksCard` in `src/data/posadaCraftDays.js`. Dev only (`import.meta.env.DEV`, absent from `dist`): `?now=<ISO>`.
- Tracking: `posada_ticket_click` (contexts `home_posada_band`, `links_posada_card`, `posada_page`), `posada_page_click` (contexts `home_posada_band`, `home_posada_band_art`, `links_posada_card`) and `posada_calendar_click` (`home_posada_band`, `home_posada_band_save_date`, `links_posada_card`, `links_posada_card_save_date`). The `/posada` page itself carries no tracking.

---

## Holiday Gift Drive (`/giftdrive`, to Dec 13, 2026)

**Facts and source.** The Holiday Gift Drive is run by LSP's Community Impact Team, on now until **Sunday, December 13, 2026**. Every fact comes from the team's two-page flyer (Nov 27, 2026; both pages shown whole at `public/images/giftdrive/flyer-1.webp`, `flyer-2.webp`): take an ornament tag off the tree at LSP (each tag is one individual's wish list), sign up on the sheet (first and last name, phone, tag number from the bottom right corner), buy a few items up to **$75 all together**, team up if that is easier, wrap in a bag not wrapping paper, keep to a general holiday theme, turn gifts in by Dec 13, return the tag if you can't finish. Gifts are for individuals at **Bethany House of Hospitality** and **Viator House of Hospitality** (the flyer's sentences, verbatim). Questions: communityimpact@latinasweatproject.com. Never add details that are not on the flyer (no drop-off hours, tag counts, perks, partner links or logos).

- **Route** `/giftdrive` (`src/pages/giftdrive.astro`), public and indexable, not in the nav or footer. Aliases: `/gift-drive` and `/holidaygiftdrive` in `astro.config.mjs` `redirects`; `404.astro` sends any case of `/giftdrive`, `/gift-drive`, `/holidaygiftdrive`, `/holiday-gift-drive`, `/lspgiftdrive`, `/gifts` (trailing slash ok, hash kept) to `/giftdrive`, never looping on `/giftdrive`. Calendar file `public/giftdrive/holiday-gift-drive-2026-12-13.ics` (all-day Dec 13). Share card `public/images/giftdrive/giftdrive-og.jpg` from `scripts/render-giftdrive-og.mjs` (flyer cream; the lockup, "On now until Dec 13" over the dots, "Take a tag. Fill a wish list.", the due date and place on the left, the flyer's gifts drawing in the middle, the X mark right). /links bubble `public/images/highlights/hl_giftdrive.jpg` (a plain crop of the flyer's gift box and tag) from `scripts/render-campaign-bubbles.mjs giftdrive` (the name re-renders that bubble only, so the other bubbles are not re-encoded).
- **Single source of truth:** `src/data/giftDrive.js`: `giftDrive` (name, `dueLabel`, `endsAt` = 2026-12-14T00:00 Central, `maxBudget`, `contactEmail`, `calendarFile`, `photo`, `flyers`), `giftDriveSteps`, `giftDriveChecklist` + `giftDriveChecklistKey` (`lsp-giftdrive-2026-checklist`), `giftDriveHouses`, `giftDrivePlacementCopy` (EN + ES), toggles `showGiftDriveHomeBand` / `showGiftDriveLinksCard`, `giftDrivePhase(now)` (`open` | `off`) and `giftDriveCountdown(now)` (Chicago calendar days: "N days left" / "Quedan N días"; Dec 12 "Gifts are due tomorrow"; Dec 13 "Gifts are due today"). The address comes from `craftDaysPlace` in `src/data/posadaCraftDays.js`.
- **Look** (Nov 27, 2026, re-skinned the same day to match the team's flyer): everything on the flyer's cream paper with its ink. Palette sampled from the flyer pixels: paper #fef9e6, ink #040501, pink #fb0b57, green #04b17a, sparkle yellow #fde511 (blue #1f7bdd and red #fa5758 exist only inside the illustration); muted text is the ink at 74%. **The flyer's own art, never redrawn** (`scripts/render-giftdrive-art.py`, recipe in its header): `public/images/giftdrive/lockup.svg`, a true vector trace (potrace, colour layers under the ink) of the title lockup "THE LATINA SWEAT PROJECT'S / HOLIDAY / GIFT DRIVE" with its sparkles, used as the page H1, the band H2 and the card H2 (an `<img>` with alt "The Latina Sweat Project's Holiday Gift Drive"); `gifts.webp` / `gifts-2x.webp`, the page-1 gifts drawing as a raster (the trace blobbed the brushes and pencils), transparent outside the drawing, never wider than 330 CSS px. Type: DM Sans 400/500/700 (the flyer's body face) on `/giftdrive`, bold where the flyer bolds (house names, the $75 limit, the due date); Shantell Sans 500 (Google Fonts, OFL, has the Spanish glyphs) for the hand-lettered lines and section headings, the closest free match to the flyer's marker hand. The homepage band and /links card keep Rubik and load Shantell only for "On now until Dec 13" (`text=` subset; the card does not use it). One colour band: the checklist on the flyer green with ink text (7.4:1); step numerals in the flyer pink (3.8:1, large text). One primary button style: flyer green, ink label, 2.5px ink outline, 12px radius, a hard 3px ink offset like the lettering, pressed state moves into the offset; secondary actions are underlined ink links. The only divider is the flyer's row of round dots (CSS `radial-gradient` tiles, `space` repeat so no dot is cut): under "On now until Dec 13" and once between How it works and Who. The tree photo (`public/images/giftdrive/tree*.{jpg,webp}`, 960x1280, tags redacted) is a plain rectangle, 3px radius, never wider than 28rem, never upscaled or filtered; 3:4 on desktop, 4:5 crop on phones. The flyer pages are shown whole with a 1px ink hairline. No chips, eyebrows, cards, soft shadows, gradients, icons, or sparkles or illustration of our own (the sparkles live only inside the lockup).
- **Page:** hero (the lockup as H1, "On now until Dec 13" in the hand face over the dots, the tree right at 1024px+, between the lockup and the copy on phones; lead, live countdown, "How it works" -> `#how`, calendar link, the tree's address), How it works (three steps, pink hand numerals), Who the gifts are for (at 1024px+ the heading, lead and "run by LSP's Community Impact Team" hold the left column and the two houses, verbatim, with the $75 and holiday-theme notes read down the right; one column below that), Before you bring it back (the flyer-green band; one cream gift tag in the flyer's outline style: a 2.5px ink outline, top corners clipped with `clip-path`, a punched hole with an ink ring via `mask`; five real checkboxes saved on the device, "You're all set..." in an `aria-live` line when all five are ticked, "Start over"; the can't-finish note + mailto beside it), then the close: Team up ("Share this page" uses `navigator.share`, else copies the URL and reads "Link copied" for 2 s), the flyer's gifts drawing and "Questions?" (the email, "Class schedule") across at 1024px+, stacked on phones; both flyer pages whole at reading size across the full measure (528 px each at desktop), each opening full size.
- **Closed state** (from `endsAt`, build time and in the browser via `[data-gd-state]`): the hero reads "The drive closed on Sunday, December 13. Thank you to everyone who took a tag." with the flyer's gifts drawing under it and no "On now" line, countdown or buttons; How it works, the checklist and Team up are hidden; Who the gifts are for gains the questions line.
- **Placements (Nov 27, 2026).** `GiftDriveHomeBand.astro` (homepage, `#gift-drive`, a LIGHT flyer-cream slot between the Giving Tuesday and Posadas bands; tree LEFT at 1024px+; the lockup as the H2 with "On now until Dec 13" and the dots under it; phones: lockup, photo, copy via grid areas with DOM order heading, copy, photo; bold ink countdown line "16 days left · Gifts due Sunday, December 13", the countdown alone on Dec 12 and 13; the green "How it works" button -> `/giftdrive`). `GiftDriveLinksCard.astro` (`/links`, `#giftdrive-card`, a cream card with the lockup, ink text and the same button, between the Giving Tuesday and Posadas cards, animation delay 67ms; bilingual with its own scoped `:global(.lang-active-*)` rules) and a "Gift Drive" bubble between those two bubbles (`data-gd-until`).
- **Seams.** Only the Giving Tuesday band (`data-gt-place`) is dark. The gift band draws the flyer's row of dots along its top (`data-gd-seam`) when the section above is light (the cream "Our new home", once Giving Tuesday has stepped back after Dec 3 or is toggled off), none while Giving Tuesday is directly above. The Posadas band draws its ruled seam whenever the gift band is directly above it (light above light). Build time: the `seam` consts in `GiftDriveHomeBand.astro` and `PosadaHomeBand.astro`. Browser: `syncPosadaSeam()` in `src/lib/posadaPlacement.js` syncs both seams against the live DOM, and `src/lib/giftDrivePlacement.js` calls it on every load (after removing the gift band when it is over), so the seams are right whichever script runs first.
- **Phases and toggles:** `open` until `endsAt`, then `off` (the band, card and bubble render nothing, and `data-gd-until` removes them from a stale build). By hand: `showGiftDriveHomeBand` / `showGiftDriveLinksCard`. Dev only: `?now=<ISO>`.
- **Tracking:** `giftdrive_page_click` (`home_giftdrive_band`, `home_giftdrive_band_art`, `links_giftdrive_card`), `giftdrive_calendar_click` (`home_giftdrive_band`, `links_giftdrive_card`, `giftdrive_page`), `giftdrive_email_click` and `giftdrive_share_click` (`giftdrive_page`).

---

## Cyber Monday Mega Sale (`/cybermonday`, Nov 30 to Dec 4, 2026)

**Facts and source.** The owner's flyer (`marketing/cyber-monday-2026/flyer.png`) as corrected by the owner on Nov 29, 2026. Sale runs Monday, Nov 30 to Friday, Dec 4, 2026 only (`startsAt` 2026-11-30T06:00Z, `endsAt` 2026-12-05T05:59:59Z, i.e. midnight to 11:59 pm Central). Merch: all LSP merch 25% off, in studio only. Gift cards (sent by email): $100 for $75, $250 for $170, $500 for $325, shown as "pay $170", never as a percentage (the flyer's 30% is not exact); the emailed card arrives with the amount paid on it and the rest of the balance is added to the recipient's account within 24 to 48 hours; if it has not appeared 48 hours after the gift card is received, email collab@latinasweatproject.com; gift cards do not expire. Class packs (for yourself or as an email gift): 5 for $75 (reg $90), 10 for $125 ($160), 15 for $200 ($300), used within 6 months of purchase. 1 Month Unlimited $75 ($125) and 6 Month Commitment $400 ($600): limit one per student, start at the first check-in, do not renew, 5 / 30 guest passes. The flyer's "6 month effective Jan 01, 2027" fine print is NOT used (replaced by "starts at your first check-in"), and its typos are fixed. Buy online at the site's existing Mariana Tek buy link (`/buy/48717`) or in studio (address from `craftDaysPlace`). Never add perks, hours or claims; never a line offering classes at no cost.

- **Single source of truth:** `src/data/cyberMonday.js`: `cyberMonday` (name, dates, labels, `buyUrl`, `contactEmail`, `lastDayISO`), `cyberMondayDeals` (flyer order; `title` groups list lines, untitled groups are one deal whose line is the heading; lines carry `name` + `was`/`now`, `pay` or `off`; notes may hold `{email}`), toggle `showCyberMondayHeaderBand`, `cyberMondayPhase(now)` (`before` | `on` | `after`), `cyberMondayCountdown(now)` (Chicago calendar days, today counting: "5 days left" ... "2 days left", "Ends tonight" on Dec 4) and `cyberMondayBandCopy(now)`.
- **Route** `/cybermonday` (`src/pages/cybermonday.astro`), public and indexable, not in nav or footer. Aliases `/cyber-monday`, `/cyberweek`, `/cyber-week`, `/megasale`, `/mega-sale` in `astro.config.mjs` `redirects`; `404.astro` sends any case of those plus `/cybermonday` and `/lspcybermonday` (hash kept, never looping). Share card `public/images/cybermonday/cybermonday-og.jpg` (1200x630) from `scripts/render-cybermonday-og.mjs` (flat yellow #FFDE59, two red tapes crossing behind the X mark and two crossing at the bottom, clear of the copy, "Cyber Monday / Mega Sale", "Nov 30 to Dec 4", three deals; all copy inside the centre 600 px column so it survives a centre square crop; the script checks fonts and bounds and fails loudly).
- **Look (the flyer, not a new identity):** re-themed Nov 29 to the owner's revised flyer, `marketing/cyber-monday-2026/flyer-v2.png` (1080x1350), which is the source of the look; the first `flyer.png` is kept (it is still the source of the facts above) but no longer sets the look. Flat yellow page #FFDE59, one ink #000 (15.8:1 on the yellow; no muted text), the flyer's flat red tape #C41007 with "MEGA SALE" in #2F2F2F Poppins 600 tracked caps (all sampled from the flyer-v2 pixels; the lettering is decorative, 2.2:1 on the red). The site's white nav above and dark footer below stay as they are: the yellow starts flat under the nav with the hero's tapes running under it, and ends flat at the footer with the closing tapes running under it. Type: Poppins italic 300 for the deal lines and 500 for headings and the H1 (the closest free match to the flyer's light geometric italic; it is also the tape's face), Roboto 400/500 upright for everything else (the flyer's intro line is Roboto). Loaded on the page only via its `head` slot. Prices inline in the deal type, regular price struck through (`<s>` with sr-only "regular price" / "sale price"). The LSP X mark is `scripts/mark_x_only.png` (black with the gold centre dot) resized whole to `public/images/cybermonday/lsp-x-mark.png`; its round window and the thin side slit are transparent in the file, so a white disc (#FFF) and a white line sit behind exactly those spots, as on flyer-v2 (neither the yellow nor the tape shows through them). The tape lives in two copy-free "stages": the hero's (two tapes crossing behind the mark, running off the sides and under the nav) and the close's (two tapes crossing, a near-flat one running under the footer and a steep one leaving through the right edge; the stage has headroom so the steep tape never shows a flat cut at its top), the flyer-v2 composition. Tapes are 140vw HTML strips turned with `rotate(atan2(var(--rise), 50vw))` (a fixed `--deg` fallback first) so they rise a set distance at the page edges at every width; stage heights and rises are per breakpoint (390 / 640 / 1024 / 1536). Lettering drifts very slowly (750 s loop over a run of 80 "MEGA SALE"s, long enough that no tape shows bare red at either end of the drift up to 2560 px), off under reduced motion. One button style: flat ink, yellow (#FFDE59) label, square; focus rings 3px ink. No chips, cards, accent bars, dividers, gradients or shadows.
- **Layout:** hero (stage; then H1 "Cyber Monday / Mega Sale" left with the intro, phase line and action down the right from 1024 px, stacked below that); deals in three columns from 1024 px (merch + gift cards / class packs / 1 Month Unlimited + 6 Month Commitment; columns 1fr 0.9fr 1.2fr so each single deal's name and prices fit on one line), two from 768 px (the two single deals side by side under), one on phones; How to buy (see below); Questions (heading / email on the same grid); the closing stage.
- **How to buy (added Nov 29, with real screenshots).** One section, shown in `before` and `on`, hidden in `after`. Copy in `src/data/cyberMonday.js`: `cyberMondayNoCode` (no code needed, the Cyber Monday price is already on each item under "Deals"), `cyberMondaySteps` (1 Open the buy page, 2 Pick your Cyber Monday item, 3 Log in and check out; each with `img` and real `alt`), `cyberMondayAfter` (Class packs and memberships: land on the LSP account, memberships start at first check-in, limit one of each per student; Gifts: emailed to the person named at checkout, "the email explains how to redeem", and a link to `#deal-giftcards` for the balance rule instead of repeating it). Then "In studio" (address; "Merch is 25% off in studio only. Ask at the front desk.", no claim about how the discount is applied). Order: heading + intro (no-code line, then the `on` Buy online button with context `cybermonday_how_to_buy`, or the `before` "Online buying opens Monday, November 30."), the three steps, the three after/in-studio blocks. Layout: phones one column (screen 358 px wide, ~477 tall, then its words); 640 to 1023 each step a row (screen 16.5rem left, words beside, centred); 768+ the three blocks across; 1024+ the section's own three EQUAL columns (heading in column 1, intro over columns 2 to 3, steps with the screen above its words, blocks under the steps) so the screenshots are all the same size. Step numerals in Poppins italic 500 (explicit width, Safari). Screens: `public/images/cybermonday/steps/1-deals.webp` (the Cyber Monday 5 and 10 Class Pack cards under Deals), `2-item.webp` (the Cyber Monday 10 Class Pack window with "Log in to purchase" / "Create one now."), `3-login.webp` (the empty Log In screen); captured Nov 29, 2026 from the public MarianaTek buy page as an anonymous visitor at 390 px, 2x, non-essential cookies declined, nothing typed or submitted; each 780x1040 webp (~9 to 31 KB), lazy with width/height, white third-party screens set straight on the yellow with no border (the white on yellow is its own edge), no shadow or rounding. Not captured (behind log in): cart, checkout, gift recipient fields, payment, confirmation, the recipient's email; describe none of them beyond the owner-confirmed facts. If MarianaTek's look or prices change, recapture (never show a gift card at an outdated price).
- **Phases** (build time, then corrected before paint by the inline script at the end of `<main>` via `[data-cm-show]`, same rules as the data file): `before` "Deals open Monday, Nov 30", a "See the deals" button, no buy link ("Online buying opens Monday, November 30."); `on` "N days left" / "Ends tonight" and the Buy online buttons; `after` "The Cyber Monday Mega Sale ended Friday, December 4. Thank you." with the deals, How to buy and buttons hidden (Questions stays). Dev only: `?now=<ISO>` (dev attribute + localhost).
- **Header band** `src/components/CyberMondayHeaderBand.astro`, the FIRST thing in `Header.astro`'s `#header-wrapper`, above the Giving Tuesday band. One link to `/cybermonday`, stable name "Cyber Monday Mega Sale, Monday November 30 to Friday December 4. See the deals", words `aria-hidden`. "CYBER MONDAY MEGA SALE" in Poppins 600 tracked caps (a `text=` subset of those letters), then "· Starts Monday, Nov 30" / "· On now through Friday, Dec 4" / "· Ends tonight" (Dec 4) in Rubik, "See the deals" and an arrow at the right; under 640 px "Starts Nov 30" / "On now" / "Ends tonight" and "Deals", under 380 px the arrow alone; the sale name always whole (checked 320 to 768 px, no overflow). 44 px tall on phones, 40 px from 1024 px. Colour: a strip of the flyer-v2 tape, red #C41007 with white words (6.13:1, AA). One look in both situations (over the yellow Giving band through Dec 1, over the white nav after), so there is no `:has(#gt-header-band)` switch any more. The tape's own #2F2F2F lettering (2.18:1) is too faint for a link, and the page yellow on the red (4.63:1) only just clears AA and read softer side by side. Phase at build time and corrected before paint by its inline script (re-checked each minute); after `endsAt` not rendered, and a stale build removes it. Skipped while `statusBanner.active` and on `/cybermonday`, `/givingtuesday*`, `/give*`, `/checkin`, `/photobooth`, `/waiver`, `/inventory`, `/shifts`, `/subs` (`CYBER_BAND_SKIP`). Header's script now lifts the wrapper by the summed heights of whichever bands are present (`cm-header-band`, `gt-header-band`), so both scroll away together; the spacer still matches the wrapper. By hand: `showCyberMondayHeaderBand = false`. Dev only: `?now=<ISO>`.
- **Tracking:** see section 13 (`cybermonday_page_click`, `cybermonday_email_click`, `cybermonday_map_click`, `membership_purchase_start` with `cybermonday_*` contexts).

## Instructor portal (`/instructors`, Nov 25, 2026)

A passcode-gated page for LSP instructors and studio coordinators, mostly read on a phone in the minutes around a class: this week, the handbook and FAQ, who to contact, ways to get involved, and a separate coordinators part. **The binding contract (privacy rule, RPCs, client API, content schema, date rules, how to edit and push content) is `src/lib/instructorPortal/README.md`.** This section covers only the look and the structure.

- **Privacy.** The repo is public and the page ships empty: `src/pages/instructors.astro` renders only the shell and a loading line, and every word of portal content arrives from Supabase after the passcode is checked in Postgres. No portal content, staff names, emails or phone numbers belong in components, comments or this file. The working copy lives in the gitignored `private/instructor-portal/content.json`. Dev only: `/instructors/?local=1` loads that working copy (the dev server serves it; nothing in `dist/`) and skips the gate; `?slug=instructors-dev` points the gate at the throwaway dev slug.
- **Route.** `noindex, nofollow`, no site Header or Footer, out of the nav, excluded from the sitemap, `Disallow: /instructors` in `robots.txt`. Aliases: `/instructor` and `/instructorportal` in `astro.config.mjs` `redirects`; `404.astro` sends any case of `/instructors`, `/instructor`, `/instructorportal`, `/instructor-portal`, `/instructorsportal` to `/instructors/`, keeping the hash so a texted link to one answer still lands on it. Viewport prop `viewport-fit=cover` plus the iOS-only `maximum-scale=1` head script from `/galaseating` (no focus zoom; pinch zoom still works). The page sets `overflow-x: clip` on `html, body` so `position: sticky` works (global CSS uses `hidden`, which kills sticky).
- **Identity: the studio's binder.** White page, one ink (#1e1e1e) with a secondary ink (#56544f) for supporting lines, Rubik 400 and 700 only, sentence case, structure from type size and space alone. One accent, the LSP highlight yellow #FFDE59, always meaning "you are here / now / this matches": the current section in the navigation, today's date in Coming up, the handbook section being read in the index, search matches, and the focused field. Nothing else is yellow. The whole LSP logo (`/images/lsp-studio-logo.png`) on the gate, the phone top bar and the desktop sidebar. Links are underlined bold ink; one solid 8 px ink button per view at most (the gate, the committee form). No cards, chips, pills, eyebrow labels, rules, accent bars, shadows, gradients, icons in circles or emoji. The coordinators part sits on Natural Sand #f5ede3 (the whole view, tab bar and sidebar included) so it reads as its own insert in the binder. Styles: `src/components/instructorPortal/portal.css`, every class prefixed `ip-`, resets at zero specificity (`:where`).
- **Gate** (`PortalGate.svelte`). Logo, h1 "Instructor portal", one lead line, a passcode field (18 px, Show/Hide), the message line right under the field (wrong passcode, `locked` with "Try again in about N minutes" from `retryAfterSeconds`, `network` "Can't reach the portal right now", `config`/`no-portal` "isn't open on this site yet"), "Remember this device for 30 days" (off by default: the token lives in `sessionStorage` and ends with the tab), and "Open the portal". No autofocus on touch devices. On load `resumePortal()` lets a returning instructor straight in; an expired session returns to the gate with a plain note. "Lock" (phone top bar) and "Lock this device" (desktop sidebar) call `lockPortal()`, clear the hash and show the gate.
- **Navigation.** Five views, one at a time, routed by the URL hash so Back walks back through what was opened: This week (`#week`, also `#coming-up`, `#most-used`, `#links`), Handbook and FAQ (`#handbook`, `#faq`, `#faq-<id>`, `#hb-<id>`, `#handbook-index`), Who to contact (`#contacts`, `#contact-<area>`), Get involved (`#involved`, `#volunteer`, `#committees`, `#fundraising`), Coordinators (`#coordinators`, `#coord-schedule`, `#coord-tools`, `#coord-todos`, `#coord-find`). Phones (under 1024 px): a slim top bar (logo, "Instructor portal", Lock) that scrolls away, and a pinned bottom tab bar of five text labels (62 px tall plus the safe area; "This / week" and "Get / involved" on two lines; type scales `clamp(12px, 3.55vw, 14px)` and the highlight's side padding `clamp(3px, 1.25vw, 7px)`, so all five labels sit whole inside a fixed 10 px margin on both sides from 320 px up, checked by measuring every tab at 320, 360, 375, 390 and 430 px with each tab active; the current one on a yellow block, `aria-current="page"`). 1024 px and up: a fixed 272 px sidebar (logo, title, the five sections with "For studio coordinators" set apart above Coordinators, the updated date and Lock at the foot). A deep link to an FAQ entry opens it and focuses its question; a view change scrolls to the top and focuses the view's h1. `links` live at the end of This week (a sixth tab would not fit a phone).
- **This week.** "This week, Nov 23 to 29" over the week's headline as the h1, its notes and shoutouts; then Most used (the `actions`, big underlined labels with a line each), Coming up (`dates`, date column with weekday, "Today" and the yellow on today) and Links. `currentWeek()` decides which note shows: past notes are labelled "Last week's notes" with a plain line saying this week's aren't up; stale or missing notes leave only "Coming up". Phones read note, Most used, Coming up, Links; from 760 px two columns (note and dates left, Most used and Links right, sticky).
- **Handbook and FAQ.** Search field first ("Try a word like late, sub or pay."), using `searchPortal()`, which matches at word starts only ("late" finds "lateness", never "related"; the yellow marks use the same rule, `wordStarts()`): results replace the page, matching FAQ entries open with the words marked yellow, handbook sections listed with a short excerpt. Then "Questions people ask", grouped by `group` (two columns from 1200 px), each a `<details>` with a plus that turns into a close mark, "Copy link to this answer" under each answer. Then the handbook reader: title, version and effective date, applies to, the `note`, the link to the original with its access line, the index ("In this handbook", two columns on tablets, a sticky column to the right of the text from 1200 px with the section being read marked), and the sections at 66ch and 18 px, each with "Copy link to this section".
- **Pending items** (`pending: true`). Shown as written, in the secondary ink, never as a warning: the holding text, then "Ask {who}:" with only the email or phone the holding text does not already show. Coordinator checklists show their note and any items "What we have so far:".
- **Who to contact.** Area as a small heading, what it covers, who, then the email (wraps only before the @) and "Call or text" + phone (a `phones` entry may be `{ label, number }`, shown as "Call or text <label>" with only the number as the link, so a row with two people says whose number is whose), each link a 44 px tap target. One, two or three columns by width.
- **Get involved.** Volunteer (items vanish the day after `until`), Join a committee (the one solid button), Fundraising and corporate partners (links and the contact emails).
- **Coordinators.** Shift schedule (a real table from 900 px with lightly banded rows; a per-day list on phones; weekend shifts as their own list), Tools, Opening and closing, Where to find things.
- **Empty and missing keys** render a short plain line ("Nothing on the calendar yet.", "No volunteer shifts are open right now.") or nothing.
- **Share card** `public/images/instructors/instructors-og.jpg` (1200x630) from `scripts/render-instructors-og.mjs`: sand ground, the X mark whole, "Instructor" / "portal" in Rubik 700 on two yellow highlighter strokes, "Latina Sweat Project", all inside the centre 630 px square. Nothing internal on it.
- **Content edits** never touch this code. The parts that change every week (`week`, `dates`, `faq` answers) are edited by staff in the dashboard (next section). Everything else: `pull`, edit the working copy, preview at `/instructors/?local=1`, then push with `scripts/instructor-portal.mjs` (README). Pull first, always: staff change the live document now, and `push` replaces all of it. `push` reads what is live first and stops, naming the sections, when the working copy would undo a change staff made (`scripts/instructor-portal-guard.mjs`; `--overwrite` to replace on purpose).

### Staff editor (`/admin#instructor-portal`, Nov 27, 2026)

A dashboard module so the people who write the weekly note can do it from a browser, often a phone, without this repo. Contract (RPCs, what a save may change, history, restore): `src/lib/instructorPortal/README.md`, "Editing content". Files: `src/components/admin/instructorPortal/` (`InstructorPortalAdminView.svelte`, `PortalPreview.svelte`, `ListRows.svelte`, all Svelte 5 runes mode), `src/lib/instructorPortal/editor.js` (pure document logic, unit tested) and `adminRemote.js` (the two RPC calls), migration `20261127120000_instructor_portal_admin.sql`.

- **Privacy.** Same rule as the portal: the module ships with no portal content. The document arrives from `instructor_portal_admin_get` after Postgres has checked the signed-in user's module grant, lives in memory only (never `localStorage`, `sessionStorage`, a URL or the console), and unsaved work survives a visit to another dashboard section in a module-level variable that a reload clears (a `beforeunload` prompt guards that).
- **Scope.** Three tabs: This week, Dates, FAQ. One plain line under them says the handbook, contacts and the rest are read only here. Postgres enforces it: a save that changes any top-level key other than `updated`, `week`, `dates`, `faq` is refused.
- **Look.** The dashboard's kit and tokens (Panel, Button, Field, Tabs, Banner, ConfirmDialog; ink on white, gold primary button), kept plain on purpose: no eyebrow labels, pills, count badges, accent bars or decorative icons. Status is words ("This week", "Coming up", "Past", "Not written yet"). One white panel, rows separated by a single hairline, every row a real `<button aria-expanded>` that opens its fields in place. Icons only where they are the control: chevron on rows, plus on add, X on remove. One gold button per screen (Save changes).
- **Phones first.** Fields stack in one column under `md`; controls are 16 px and 44 px tall under `md` (the kit's 14 px would make iOS zoom); the three tabs fit a 320 px screen, which is why there is no fourth. Site-wide, `position: sticky` does not work (html and body both clip sideways overflow), so the pinned Preview / Save bar is `position: fixed`, lined up with the view by measuring it, and only shown while the header's Save button is scrolled out of sight.
- **This week.** First line says what instructors see today (`portalWeekLine`). "Add the week of Nov 30 to Dec 6" offers the first Monday to Sunday week with no note (`nextWeekRange`) and puts the cursor in its headline. Entries show newest first by reversing document order, never by sorting, so a row cannot jump while its date is being typed; `prepareForSave` sorts on save. Notes and shoutouts are one box per point (`ListRows`): Enter or a pasted list splits into boxes, and list markers are stripped. Notes written by hand with headings or paragraphs show read only with a "Replace with a plain list" button rather than being flattened silently.
- **Dates.** Add, edit, remove. Blank optional fields are dropped on save, past dates are labelled "Past, hidden on the portal" with one button to clear them, and the list is put in order on save.
- **FAQ.** Grouped as on the portal. The answer is a plain textarea (blank line between paragraphs, `- ` bullets, `1. ` numbers; `blocksToText` / `textToBlocks`), and an answer nobody touches is saved back byte for byte. "Not written yet" is the `pending` switch; question, group and id are read only.
- **Preview.** A full-screen `<dialog>` that mounts the real `WeekView` and `HandbookView` with `portal.css`, so it is the portal's own rendering at this screen's width (phone layout on a phone). The dashboard-styled chrome is a top bar on phones and a 272 px column from 1024 px, the width of the real sidebar, so the page area matches the real one. "Show it as of" lists today and the first day of each upcoming note, because the portal picks the note by date and next week's note is invisible today; it opens on the new note's first day when that is the only weekly change. Links never navigate (unsaved work would be lost, and a `#hash` would change the dashboard's own route): in-page ones scroll inside the preview, others show where they go. The portal's "Copy link" buttons are hidden there.
- **Saving.** `prepareForSave` then `validateContent`; errors are listed in plain words (`plainProblems`), each a button that opens the row at fault, and the list shrinks as they are fixed. Warnings show as "Worth a look" and do not block. The save sends back the version it loaded; if someone else saved first the editor loads theirs and re-applies this person's changes when they touched different sections (`rebaseDraft`), or keeps their version on screen and names the section when both changed the same one. Every message is one plain sentence from `adminReasonText`, including "not switched on yet" when the migration is not applied.
- **Testing.** `astro dev`, then `/admin?slug=instructors-dev#instructor-portal` (DEV-only switch, with a warning banner). Never test against `instructors`. Unit tests: `node src/lib/instructorPortal/test/editor.test.mjs` and `adminRemote.test.mjs`.

---

## 🧠 14. Project Memory & Change Record Rules

Treat `design.md` as the durable memory for the website's design system, structure, third-party integrations, and routing conventions.

1. **Always Update This Handbook**: Any change to a website page, layout, component, public route, embedded form, third-party backend integration, navigation surface, or major visual pattern must include a corresponding `design.md` update in the same work session.
2. **Record Functional Contracts**: When adding forms, iframes, redirects, APIs, analytics events, or external services, document the endpoint, important field IDs, required hidden inputs, and QA expectations.
3. **Record Visual Decisions**: When adding a new page or major section, document the color theme, layout structure, responsive behavior, and any special interaction rules.
4. **Use `404.astro` for Case-Insensitive Public Links**: New public pages and campaign links must be considered for `src/pages/404.astro` routing so mixed-case URLs like `/Feedback`, `/FEEDBACK`, or flyer variants still land correctly.
5. **Event Changes Must Update the Map**: When events are added, removed, expired, or reordered, update the event listings, homepage carousel, relevant route/link surfaces, and this handbook's current section/event notes together.
6. **Keep This File Current Over Perfect**: A concise but accurate update is better than leaving undocumented drift.

**Cyber Monday Mega Sale (added Nov 29, 2026):** Mon Nov 30 to Fri Dec 4; `/cybermonday` and a site-wide header band above the Giving Tuesday band; gone after Dec 4 (11:59 pm Central). Not on `/events`, the nav, the footer or `/links`.

**Holiday Gift Drive (added Nov 27, 2026):** on until Sun Dec 13; `/giftdrive`, homepage band between Giving Tuesday and LSP Posadas, `/links` card + bubble between those two; gone after Dec 13. Not on `/events`, the nav or the footer.

**Current dated-event map (Nov 19, 2026):** LSP Giving Tuesday (gifts Nov 19 to Dec 1, 11:59 pm Central; `/givingtuesday`, homepage band under "Our new home", `/links` first card + first bubble; thank-you state to Dec 3, then gone) and LSP Posadas + Posada Craft Days (craft days Nov 24, Nov 25, Dec 3, Dec 10, Dec 17; LSP Posadas Dec 19; `/posada`, homepage band after Giving Tuesday, `/links` second card + second bubble; save-the-date only after Dec 17, gone after Dec 19). Recaps and evergreen below them: the ribbon cutting (`/links` card and homepage first-visit intro until Nov 30, see `src/data/studioOpening.js`), the Mural Park opening, Día de los Muertos. Neither campaign is on `/events`, the nav or the footer.

**Earlier dated-event map (Sep 30, 2026):** Pop Up Week 1 (Oct 5 – 11, Option I; `/popup`, homepage hero pill + A New Chapter band, `/schedule`, `/classes`, `/events` header strip, `/links` first card + bubble) and The Collective Finish Line (Oct 5 – 14, Option J; `/finishline`, homepage Monday Miles note + first carousel card, `/events` `#finishline` section right after the header, `/links` second card + bubble, `/popup` Chicago Art Dept cross-link, 404 aliases). Both auto-hide on their own after their end instants; see their contracts in section 2.

---

## 🚀 15. Summary checklist for Future Developers

When modifying or expanding the website, adhere strictly to these principles:
- **Never use plain color placeholders**: Always match elements to the brand's HSL/Hex token schemes.
- **Maintain the Alternating Background Cadence**: Keep the rhythmic light/dark layout transitions when building long homepage flows.
- **Alternate Media Sides on the Homepage**: For two-column spotlights on `index.astro`, swing the graphic/flyer from one side to the other between consecutive sections (use `lg:order-*`) so the layout zig-zags instead of stacking every image on the same edge.
- **Re-audit After Event Adds/Removals**: Event changes on the homepage must include a background-cadence check, a media-side check, and a `design.md` update in the same work session.
- **Maintain Vertical Video Experience Quirks**: When working with iframe overlays in portals like `2025ytt.astro`, always insert a programmatic `.ytt-drag-overlay` to catch drag events.
- **Maintain Visual Mobile Framing on Desktop**: When creating immersive, storytelling slides (`wrapped.astro`), use absolute background blurs overlayed by clear device-proportional frames on wide viewports.
- **Update `design.md` With Every Website Change**: This handbook is the project's memory; keep it synchronized with the actual site.
- **Use the 404 Redirect Engine**: Rather than implementing expensive backend routing redirects, append public-page and campaign redirect queries to `src/pages/404.astro` so links resolve case-insensitively.
- **Keep Admin Dashboards Lightweight**: Frame dashboards in Astro, but do the heavy lifting in Svelte components utilizing `client:only="svelte"` for maximum client-side performance.
