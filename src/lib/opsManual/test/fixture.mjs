// Studio operations manual · shared test fixture.
//
// PRIVACY: every name and sentence below is invented for this file.

export const VALID = {
  version: 1,
  title: "Sample Studio Manual",
  docUrl: "https://docs.example.org/manual",
  notice: "Practice copy for tests.",
  sections: [
    {
      id: "welcome",
      title: "Welcome",
      audience: "Everyone",
      blocks: [
        { type: "p", text: "Write to **desk@example.org** with questions." },
        { type: "note", text: "Keep this page handy." },
        { type: "heading", text: "Basics" },
        { type: "list", ordered: true, items: ["First", { text: "Second", items: [{ text: "Deeper", items: ["Deepest"] }] }] },
        { type: "letter", title: "Sample letter", text: "Hello friend,\n\nSee you soon." },
      ],
    },
    {
      id: "duties",
      title: "Duties",
      blocks: [
        { type: "tasks", id: "close-front", title: "Close the front", part: "closing", order: 20, items: [
          { id: "lock-door", text: "Lock the door" },
          { id: "lamps-off", text: "Lamps off", lead: true },
        ] },
        { type: "tasks", id: "open-front", title: "Open the front", part: "opening", order: 10, items: [
          { id: "unlock-door", text: "Unlock the door", items: ["Use the blue key"] },
          { id: "play-music", text: "Play music" },
          { id: "be-kind", text: "Be kind", remind: true },
        ] },
        { type: "tasks", id: "desk-time", title: "Desk time", part: "shift", items: [
          { id: "greet-guests", text: "Greet guests" },
          { id: "guide-note", text: "Guide only", checklist: false },
        ] },
        { type: "tasks", id: "desk-first", title: "Desk first", part: "shift", order: 5, items: [
          { id: "count-mats", text: "Count mats" },
        ] },
        { type: "tasks", id: "room-red", title: "Red room", part: "cleaning", order: 30, items: [
          { id: "wipe-mirror", text: "Wipe the mirror" },
          { id: "sweep-red", text: "Sweep" },
        ] },
        { type: "tasks", id: "weekly-wash", title: "Weekly", part: "weekly", order: 40, items: [
          { id: "wash-towels", text: "Wash towels" },
        ] },
      ],
    },
  ],
};
