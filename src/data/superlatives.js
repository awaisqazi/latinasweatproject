// The instructor superlatives (/superlatives and /admin#superlatives).
// Ari's list for the team bonding day, Dec 28 2026, in Ari's order.
//
// `text` finishes the group's `lead`. Wording can change at any time. A `key` is
// what the database stores, so never change or reuse one once people have voted.
export const superlativeGroups = [
  {
    key: "most-likely-to",
    lead: "Most likely to",
    items: [
      { key: "hold-a-plank", text: "make you hold a plank" },
      { key: "matching-set", text: "show up in a matching set" },
      { key: "posts-their-class", text: "post their class on social media" },
      { key: "brings-their-pet", text: "bring their pet" },
      { key: "backpacks-the-world", text: "backpack around the world" },
      { key: "tarot-cards", text: "bring out the tarot cards" },
      { key: "studio-after-hours", text: "be at the studio after hours" },
      { key: "theme-class", text: "have a theme class" },
      { key: "makes-it-up", text: "make up their class as they go" },
      { key: "uses-props", text: "use props for class" },
      { key: "brings-their-laptop", text: "bring their laptop with them" },
      { key: "karaoke-mic", text: "take the mic during karaoke" },
      { key: "group-pic", text: "take a group pic" },
      { key: "buzzball", text: "bring out the BuzzBall" },
      { key: "dance-battle", text: "win a dance battle" },
      { key: "snacks-for-everyone", text: "bring snacks for everyone" },
      { key: "fire-playlist", text: "have a fire playlist" },
      { key: "remembers-names", text: "remember everyone's name" },
    ],
  },
  {
    key: "who-is",
    lead: "Who is",
    items: [
      { key: "chattiest", text: "the chattiest" },
      { key: "loudest-in-class", text: "the loudest in class" },
      { key: "most-soft-spoken", text: "the most soft spoken" },
      { key: "golden-retriever", text: "the golden retriever" },
      { key: "funniest", text: "the funniest" },
      { key: "most-punctual", text: "the most punctual" },
      { key: "most-reliable", text: "the most reliable" },
      { key: "bookworm", text: "the bookworm" },
    ],
  },
];

export const superlatives = superlativeGroups.flatMap((group) =>
  group.items.map((item) => ({ ...item, group: group.key, lead: group.lead })),
);
