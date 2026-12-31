// Turns the class details in an email link into a calendar entry.
//
// The automatic emails (Xplor Growth) can only fill in text such as
// "January 6, 2027" and "6:00 PM": no end time and no date a calendar can read.
// They link to /add-to-calendar?t=<time>&d=<date>&c=<class name>.
// The class name is LAST on purpose: a name like "Barre & Burn" would otherwise
// cut the link in two. Everything after "c=" is the name.
//
// Times are Chicago wall-clock times, whatever the visitor's own time zone is.

export const CLASS_MINUTES = 45;
export const TIME_ZONE = "America/Chicago";
export const PLACE = "LSP at Mural Park, 924 W 19th Place, 4th floor, Chicago, IL 60608";
export const NOTES =
    "Come 5 to 10 minutes early and check in at the front desk on the 4th floor. " +
    "Doors close 5 minutes after class begins.\n\n" +
    "If you can't make it, cancel by 5 pm the day before. After that, a late cancellation is $5 and a missed class is $10. " +
    "Deleting this calendar entry does not cancel your spot: https://latinasweatproject.com/account";

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const pad = (n) => String(n).padStart(2, "0");

const decode = (s) => {
    const spaced = s.replace(/\+/g, " ");
    try {
        return decodeURIComponent(spaced);
    } catch {
        return spaced; // a stray % in a name
    }
};

/** Reads the link. Returns null if anything needed is missing or wrong. */
export function readClassLink(search) {
    const q = String(search || "").replace(/^\?/, "").replace(/&amp;/g, "&");
    const at = q.search(/(^|&)c=/);
    if (at < 0) return null;
    const name = decode(q.slice(q.indexOf("c=", at) + 2)).replace(/\s+/g, " ").trim().slice(0, 80);
    const rest = Object.fromEntries(
        q.slice(0, at).split("&").filter(Boolean).map((x) => {
            const i = x.indexOf("=");
            return i < 0 ? [x, ""] : [x.slice(0, i), decode(x.slice(i + 1))];
        }),
    );
    const d = /([A-Za-z]+)\.?\s+(\d{1,2}),?\s+(\d{4})/.exec(rest.d || "");
    const t = /^\s*(\d{1,2}):(\d{2})\s*([ap])\.?m\.?/i.exec(rest.t || "");
    if (!name || /[<>{}]/.test(name) || !d || !t) return null;
    const month = MONTHS.findIndex((m) => d[1].length >= 3 && m.startsWith(d[1].toLowerCase()));
    const day = +d[2], year = +d[3], h12 = +t[1], minute = +t[2];
    if (month < 0 || h12 < 1 || h12 > 12 || minute > 59) return null;
    const hour = (h12 % 12) + (t[3].toLowerCase() === "p" ? 12 : 0);
    // Date.UTC is used as a plain calculator here, not as a real moment.
    const start = new Date(Date.UTC(year, month, day, hour, minute));
    if (start.getUTCMonth() !== month || start.getUTCDate() !== day) return null; // February 30
    const end = new Date(start.getTime() + CLASS_MINUTES * 60000);
    return { name, start: stamp(start), end: stamp(end), dateText: dateText(start), timeText: timeText(start) };
}

const stamp = (x) =>
    `${x.getUTCFullYear()}${pad(x.getUTCMonth() + 1)}${pad(x.getUTCDate())}T${pad(x.getUTCHours())}${pad(x.getUTCMinutes())}00`;
const dateText = (x) => x.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });
const timeText = (x) => `${x.getUTCHours() % 12 || 12}:${pad(x.getUTCMinutes())} ${x.getUTCHours() < 12 ? "AM" : "PM"}`;

const title = (c) => `${c.name} at LSP`;

export function googleLink(c) {
    const q = new URLSearchParams({
        action: "TEMPLATE", text: title(c), dates: `${c.start}/${c.end}`, ctz: TIME_ZONE, location: PLACE, details: NOTES,
    });
    return `https://calendar.google.com/calendar/render?${q}`;
}

// Calendar files: these characters need a backslash, and lines stay under 75 bytes.
const esc = (s) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const fold = (line) => {
    const out = [];
    let now = "", bytes = 0;
    for (const ch of line) {
        const n = new TextEncoder().encode(ch).length;
        if (bytes + n > 74) { out.push(now); now = " "; bytes = 1; }
        now += ch; bytes += n;
    }
    return [...out, now].join("\r\n");
};

// Clock minutes from noon the day before to the start of class.
const minutesFromNoonBefore = (c) => 12 * 60 + Number(c.start.slice(9, 11)) * 60 + Number(c.start.slice(11, 13));

export function calendarFile(c, now = new Date()) {
    const id = `${c.start}-${c.name.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-")}`;
    return [
        "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//The Latina Sweat Project//Classes//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
        "BEGIN:VTIMEZONE", `TZID:${TIME_ZONE}`,
        "BEGIN:DAYLIGHT", "DTSTART:20070311T020000", "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU", "TZOFFSETFROM:-0600", "TZOFFSETTO:-0500", "TZNAME:CDT", "END:DAYLIGHT",
        "BEGIN:STANDARD", "DTSTART:20071104T020000", "RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU", "TZOFFSETFROM:-0500", "TZOFFSETTO:-0600", "TZNAME:CST", "END:STANDARD",
        "END:VTIMEZONE",
        "BEGIN:VEVENT",
        `UID:${id}@latinasweatproject.com`,
        `DTSTAMP:${now.toISOString().replace(/[-:]|\.\d+/g, "")}`,
        `DTSTART;TZID=${TIME_ZONE}:${c.start}`,
        `DTEND;TZID=${TIME_ZONE}:${c.end}`,
        `SUMMARY:${esc(title(c))}`,
        `LOCATION:${esc(PLACE)}`,
        `DESCRIPTION:${esc(NOTES)}`,
        // Noon the day before: there is still time to cancel without a fee.
        // (Google's link cannot carry alerts; it uses the person's own.)
        "BEGIN:VALARM", "ACTION:DISPLAY", `TRIGGER:-PT${minutesFromNoonBefore(c)}M`, "DESCRIPTION:Can't make it? Cancel by 5 pm today and there is no fee.", "END:VALARM",
        "BEGIN:VALARM", "ACTION:DISPLAY", "TRIGGER:-PT120M", `DESCRIPTION:${esc(title(c))}`, "END:VALARM",
        "END:VEVENT", "END:VCALENDAR", "",
    ].map(fold).join("\r\n");
}
