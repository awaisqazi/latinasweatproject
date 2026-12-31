// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import svelte from '@astrojs/svelte';
import sitemap from '@astrojs/sitemap';

// https://astro.build/config
export default defineConfig({
  integrations: [
    svelte(),
    sitemap({
      filter: (page) => {
        // Exclude admin, internal, and redirect-only pages from sitemap
        const excluded = [
          '/shifts', '/checkin', '/volunteeradmin', '/subsadmin',
          '/subs', '/electionadmin', '/elections', '/admin/',
          '/gala/live', '/gala/volunteer-checkin', '/gala/pledges', '/gala/control', '/gala/admin',
          '/marketing', '/forms', '/register', '/account',
          '/intake', '/donate', '/lspgala', '/galaraffle',
          '/silentauction', '/teachertrainingclasses', '/teach/',
          '/potluck', '/eventsrequest', '/adobe', '/galaseating',
          '/movecrew', '/committee', '/friendsgiving', '/givingtuesday/join',
          '/givingtuesday/kit', '/give/', '/instructors', '/instructor/',
          '/instructorportal', '/superlatives', '/superlative/',
          '/operations', '/checklist', '/manual/', '/opsmanual',
          '/shiftchecklist', '/shifttasks',
          // LSP Posadas volunteers: unlisted (noindex), shared by link.
          '/posada/volunteer', '/posadavolunteer', '/posada-volunteer',
          // Private and corporate events interest form: unlisted (noindex),
          // reached from the QR on the LSP Posadas flyer. Aliases are
          // redirect-only pages.
          '/privateevent', '/private-events', '/corporateevents', '/corporate-events',
          '/eventinterest', '/spacerental', '/space-rental', '/rental', '/rentals', '/hostyourevent',
          // Por Amor A Mi Pueblo (Dec 2026): the page /poramor IS in the
          // sitemap; these aliases are redirect-only pages.
          '/poramoramipueblo', '/por-amor', '/showcase', '/artshowcase',
          // Short link to the Zeffy merch checkout (Dec 2026): redirect only.
          '/merch',
          // Add a booked class to a calendar: noindex, reached from the class emails.
          '/add-to-calendar',
          // Kids Yoga waiver aliases: redirect-only pages. The waiver itself
          // (/kidsyoga/waiver/) stays in the sitemap.
          '/kidsyogawaiver', '/kids-yoga-waiver',
        ];
        // Aliases of /new-to-lsp (redirect-only). Matched whole: '/new' inside
        // includes() would also drop /new-to-lsp itself.
        const newAliases = [
          '/new', '/newtolsp', '/new-here', '/first-class', '/firstclass', '/class-guide',
        ];
        if (newAliases.includes(new URL(page).pathname.replace(/\/+$/, ''))) return false;
        return !page.endsWith('/kidsyoga/') && !excluded.some((path) => page.includes(path));
      },
    }),
  ],
  // Legacy admin dashboards, consolidated into the unified portal at /admin
  redirects: {
    '/volunteeradmin': '/admin',
    '/subsadmin': '/admin',
    '/electionadmin': '/admin',
    // Short link for the Día de los Muertos 2026 teaser page
    '/ddlm': '/diadelosmuertos',
    // Aliases for the Posada Craft Days volunteer sign-up
    '/posadas': '/posada',
    '/craftdays': '/posada',
    // LSP Posadas volunteers (unlisted, Dec 2026); other cases in 404.astro.
    '/posadavolunteer': '/posada/volunteer',
    '/posadavolunteers': '/posada/volunteer',
    '/posada-volunteer': '/posada/volunteer',
    '/posada-volunteers': '/posada/volunteer',
    // Private and corporate events interest form (unlisted, Dec 2026);
    // other cases in 404.astro.
    '/private-events': '/privateevents',
    '/privateevent': '/privateevents',
    '/corporateevents': '/privateevents',
    '/corporate-events': '/privateevents',
    '/eventinterest': '/privateevents',
    '/spacerental': '/privateevents',
    '/space-rental': '/privateevents',
    '/rental': '/privateevents',
    '/rentals': '/privateevents',
    '/hostyourevent': '/privateevents',
    // Holiday Gift Drive (to Dec 13 2026); other cases in 404.astro.
    '/gift-drive': '/giftdrive',
    '/holidaygiftdrive': '/giftdrive',
    // Cyber Monday Mega Sale (Nov 30 to Dec 4 2026); other cases in 404.astro.
    '/cyber-monday': '/cybermonday',
    '/cyberweek': '/cybermonday',
    '/cyber-week': '/cybermonday',
    '/megasale': '/cybermonday',
    '/mega-sale': '/cybermonday',
    // Alias for the Halloween + Día de los Muertos weekend waiver
    '/waivers': '/waiver',
    // Kids Yoga waiver (2027); other cases in 404.astro.
    '/kidsyoga': '/kidsyoga/waiver',
    '/kidsyogawaiver': '/kidsyoga/waiver',
    '/kids-yoga-waiver': '/kidsyoga/waiver',
    // New to LSP? class guide (Dec 2026); other cases in 404.astro.
    '/new': '/new-to-lsp',
    '/newtolsp': '/new-to-lsp',
    '/new-here': '/new-to-lsp',
    '/first-class': '/new-to-lsp',
    '/firstclass': '/new-to-lsp',
    '/class-guide': '/new-to-lsp',
    // Singular of the instructor superlatives page (unlisted)
    '/superlative': '/superlatives',
    // Aliases for the passcode-gated instructor portal
    '/instructor': '/instructors',
    '/instructorportal': '/instructors',
    // Aliases for the studio operations manual and the shift checklist
    '/manual': '/operations',
    '/opsmanual': '/operations',
    '/shiftchecklist': '/checklist',
    // Short link a chair can bookmark: the dashboard's Shift Tasks view. The
    // static redirect page is a meta refresh to this exact string, so the
    // #hash survives (checked in astro/dist/core/build/generate.js).
    '/shifttasks': '/admin#shift-tasks',
    // Por Amor A Mi Pueblo call for submissions (Dec 2026); other cases in
    // 404.astro.
    '/poramoramipueblo': '/poramor',
    '/por-amor': '/poramor',
    '/por-amor-a-mi-pueblo': '/poramor',
    '/showcase': '/poramor',
    '/artshowcase': '/poramor',
  },

  // Your existing Vite config for Tailwind v4
  vite: {
    plugins: [tailwindcss()]
  },

  // Add these lines for GitHub Pages deployment
  site: 'https://latinasweatproject.com',
  base: '/',
});
